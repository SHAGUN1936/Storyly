// Lets a page react to someone blowing into the microphone (e.g. to put out birthday candles)
// without ever giving the page the microphone.
//
// Pages run in a sandboxed iframe that any template author can write, so the iframe has no microphone access.
// The site listens instead and only tells the page "a blow happened". Sound is measured in memory: it is never
// recorded, stored or sent anywhere. The browser asks the visitor first, and listening always ends by itself.
//
// Messages from the page: storyly:blow-start, storyly:blow-stop
// Messages to the page:   storyly:blow (one per puff), storyly:blow-level { level: 0 to 1 }, storyly:blow-status { status }
//   asking → listening → ended, or denied / unavailable instead of listening

import { useEffect, type RefObject } from "react";

type Status = "asking" | "listening" | "ended" | "denied" | "unavailable";

/** Listening stops after this long, whatever happens. */
const MAX_LISTENING = 30_000;
/** How long a blow must last to count once. A longer breath counts again, so one can put out several candles. */
const PUFF = 180;
/** Opening a phone's microphone often makes a thump, so nothing counts at first. */
const WARM_UP = 350;
/** Quietest level that can be a blow (0 to 1), and how far above the room's own noise it must be. */
const MIN_LEVEL = 0.025;
const ABOVE_ROOM = 2.8;
const MAX_ROOM = 0.018;
/** So loud that the microphone is certainly being blown on. */
const VERY_LOUD = 0.2;
/** How closely a sound must repeat itself to be taken for a voice or a tune (0 to 1). */
const REPEATS = 0.72;

/**
 * Whether the sound repeats itself at the pitch of a voice (80 to 500 times a second). Breath on a microphone never
 * does, whether the phone passes it on as a deep rumble (blown from close) or filters that away and leaves a hiss.
 */
function isVoiced(wave: Float32Array, rate: number) {
  // Every second or third sample is enough, and keeps this light on a phone
  const step = Math.max(1, Math.round(rate / 16_000));
  const size = Math.floor(wave.length / step / 2);
  const first = Math.floor(rate / step / 500);
  const last = Math.min(size, Math.ceil(rate / step / 80));
  let lowest = 1;
  for (let lag = 1; lag <= last; lag++) {
    let both = 0;
    let power = 0;
    for (let i = 0; i < size; i++) {
      const a = wave[i * step];
      const b = wave[(i + lag) * step];
      both += a * b;
      power += a * a + b * b;
    }
    const alike = power ? (2 * both) / power : 0;
    // It must first stop looking like itself, then come back: a slow rumble only drifts away
    if (lag >= first && alike > REPEATS && alike - lowest > 0.4) return true;
    lowest = Math.min(lowest, alike);
  }
  return false;
}

/** Starts listening. Returns a function that stops it, even while the browser is still asking. */
function listenForBlows(onBlow: () => void, onStatus: (status: Status) => void, onLevel: (level: number) => void) {
  let stopped = false;
  let stream: MediaStream | undefined;
  let context: AudioContext | undefined;
  let ticker: ReturnType<typeof setInterval> | undefined;
  let limit: ReturnType<typeof setTimeout> | undefined;
  let button: HTMLButtonElement | undefined;

  function stop(status: Status = "ended") {
    if (stopped) return;
    stopped = true;
    clearInterval(ticker);
    clearTimeout(limit);
    button?.remove();
    stream?.getTracks().forEach((track) => track.stop());
    void context?.close().catch(() => {});
    document.removeEventListener("visibilitychange", onHide);
    onStatus(status);
  }
  function onHide() {
    if (document.hidden) stop();
  }

  async function start() {
    onStatus("asking");
    // Missing on http:// pages and in some apps' built-in browsers
    if (!navigator.mediaDevices?.getUserMedia) return stop("unavailable");
    document.addEventListener("visibilitychange", onHide);
    try {
      // Created before the wait, while the visitor's tap still counts as permission to start audio
      context = new AudioContext();
      void context.resume().catch(() => {});
      const opened = await navigator.mediaDevices.getUserMedia({
        // These clean up speech, which removes exactly the sound we need
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      if (stopped) return opened.getTracks().forEach((track) => track.stop());
      stream = opened;
      // Some phones only start audio from a tap on this website itself, and the tap inside the page may not count
      await Promise.race([context.resume(), new Promise((done) => setTimeout(done, 600))]);
      if (stopped) return;
      if (context.state !== "running") await tapToStart(context);
      if (stopped) return;
    } catch (err) {
      return stop((err as Error).name === "NotAllowedError" ? "denied" : "unavailable");
    }

    const analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0;
    // Not connected to the speakers, so nothing is played back
    context.createMediaStreamSource(stream).connect(analyser);
    const wave = new Float32Array(analyser.fftSize);
    const rate = context.sampleRate;

    let room = MIN_LEVEL / ABOVE_ROOM;
    let blowing = 0;
    let last = performance.now();
    const began = last;
    ticker = setInterval(() => {
      const now = performance.now();
      const passed = Math.min(now - last, 100);
      last = now;

      analyser.getFloatTimeDomainData(wave);
      const level = Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length);

      // The room's own noise: quick to follow it down, slow to follow it up, so a breath is not mistaken for the room
      room += (Math.min(level, MAX_ROOM) - room) * (level < room ? 0.3 : now - began < WARM_UP ? 0.15 : 0.006);
      if (now - began < WARM_UP) return;

      const threshold = Math.max(MIN_LEVEL, room * ABOVE_ROOM);
      const breath = level > VERY_LOUD || (level > threshold && !isVoiced(wave, rate));
      const strength = Math.min(1, Math.max(0, (level - room * 1.4) / (threshold * 2)));
      onLevel(breath ? Math.max(0.5, strength) : strength * 0.35);
      if (breath) {
        blowing += passed;
      } else {
        // A breath is uneven, and some phones turn it down part way, so a dip only slowly undoes the count
        blowing = Math.max(0, blowing - passed * 0.6);
      }
      if (blowing >= PUFF) {
        blowing = 0;
        onBlow();
      }
    }, 40);
    clearTimeout(limit);
    limit = setTimeout(() => stop(), MAX_LISTENING);
    onStatus("listening");
  }

  /** Shows a button over the page, and waits until its tap has started the audio. */
  function tapToStart(audio: AudioContext) {
    return new Promise<void>((done) => {
      const el = (button = document.createElement("button"));
      el.type = "button";
      el.textContent = "🎤 Mic chalu karne ke liye yahan tap kijiye";
      el.style.cssText =
        "position:fixed;z-index:2147483647;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);width:max-content;max-width:calc(100vw - 32px);padding:16px 22px;border:1px solid rgba(255,255,255,.35);border-radius:999px;background:#151515;color:#fff;font:600 15px/1.3 system-ui,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,.45)";
      el.onclick = () => {
        void audio.resume().then(() => {
          el.remove();
          done();
        });
      };
      document.body.appendChild(el);
      // Not waiting for ever
      limit = setTimeout(() => stop(), MAX_LISTENING);
    });
  }

  void start();
  return () => stop();
}

/** Answers the page in `frame` when it asks to listen for blowing. */
export function useBlowDetector(frame: RefObject<HTMLIFrameElement | null>) {
  useEffect(() => {
    let stop: (() => void) | undefined;

    function onMessage(e: MessageEvent) {
      const page = frame.current?.contentWindow;
      if (!page || e.source !== page) return;
      if (e.data?.type === "storyly:blow-stop") {
        stop?.();
        stop = undefined;
      }
      if (e.data?.type !== "storyly:blow-start") return;
      stop?.();
      // "*" because a sandboxed page has no origin of its own; these messages hold nothing private
      stop = listenForBlows(
        () => page.postMessage({ type: "storyly:blow" }, "*"),
        (status) => page.postMessage({ type: "storyly:blow-status", status }, "*"),
        (level) => page.postMessage({ type: "storyly:blow-level", level }, "*"),
      );
    }

    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      stop?.();
    };
  }, [frame]);
}
