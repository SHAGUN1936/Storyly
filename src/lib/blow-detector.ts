// Lets a page react to someone blowing into the microphone (e.g. to put out birthday candles)
// without ever giving the page the microphone.
//
// Pages run in a sandboxed iframe that any template author can write, so the iframe has no microphone access.
// The site listens instead and only tells the page "a blow happened". Sound is measured in memory: it is never
// recorded, stored or sent anywhere. The browser asks the visitor first, and listening always ends by itself.
//
// Messages from the page: storyly:blow-start, storyly:blow-stop
// Messages to the page:   storyly:blow (one per puff), storyly:blow-status { status }
//   asking → listening → ended, or denied / unavailable instead of listening

import { useEffect, type RefObject } from "react";

type Status = "asking" | "listening" | "ended" | "denied" | "unavailable";

/** Listening stops after this long, whatever happens. */
const MAX_LISTENING = 20_000;
/** How long a blow must last to count once. A longer breath counts again, so one can put out several candles. */
const PUFF = 300;
/** Quietest level that can be a blow (0 to 1), and how far above the room's own noise it must be. */
const MIN_LEVEL = 0.05;
const ABOVE_ROOM = 3;
/** Air hitting a microphone is mostly a low rumble; voices and music reach higher. */
const LOW_HZ = 400;
const LOW_SHARE = 0.5;

/** Starts listening. Returns a function that stops it, even while the browser is still asking. */
function listenForBlows(onBlow: () => void, onStatus: (status: Status) => void) {
  let stopped = false;
  let stream: MediaStream | undefined;
  let context: AudioContext | undefined;
  let ticker: ReturnType<typeof setInterval> | undefined;
  let limit: ReturnType<typeof setTimeout> | undefined;

  function stop(status: Status = "ended") {
    if (stopped) return;
    stopped = true;
    clearInterval(ticker);
    clearTimeout(limit);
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
      await context.resume();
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
    const bands = new Float32Array(analyser.frequencyBinCount);
    const lowBands = Math.ceil(LOW_HZ / (context.sampleRate / analyser.fftSize));

    let room = MIN_LEVEL / ABOVE_ROOM;
    let blowing = 0;
    let last = performance.now();
    ticker = setInterval(() => {
      const now = performance.now();
      const passed = Math.min(now - last, 100);
      last = now;

      analyser.getFloatTimeDomainData(wave);
      const level = Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length);
      analyser.getFloatFrequencyData(bands);
      let low = 0;
      let all = 0;
      bands.forEach((db, i) => {
        const power = 10 ** (db / 10);
        all += power;
        if (i < lowBands) low += power;
      });

      const isBlow = level > Math.max(MIN_LEVEL, room * ABOVE_ROOM) && low / all > LOW_SHARE;
      if (isBlow) {
        blowing += passed;
      } else {
        // A breath is uneven, so a short dip only slows the count down
        blowing = Math.max(0, blowing - passed * 2);
        room += (Math.min(level, MIN_LEVEL) - room) * 0.05;
      }
      if (blowing >= PUFF) {
        blowing = 0;
        onBlow();
      }
    }, 40);
    limit = setTimeout(() => stop(), MAX_LISTENING);
    onStatus("listening");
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
      );
    }

    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      stop?.();
    };
  }, [frame]);
}
