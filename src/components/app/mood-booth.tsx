"use client";

// A photo booth for visitors. They choose how they feel, the live picture gets that mood's light and weather,
// and a countdown takes three photos that become one strip.
//
// The camera only starts when they press its button (and then the browser asks too), and stops after the third
// photo or when this closes. Photos stay on their device unless they add the strip to their reply and send that.

import { Camera, Check, Download, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { VisitorDialog, visitorButton } from "./visitor-dialog";

type Kind = "petals" | "rain" | "embers" | "stars" | "hearts";
type Mood = { id: string; label: string; kind: Kind; light: [string, string]; blend: GlobalCompositeOperation };

/** Their ids are the weather choices of the birthday page, so the booth starts on the mood picked there. */
const MOODS: Mood[] = [
  {
    id: "sun",
    label: "Khush",
    kind: "petals",
    light: ["rgba(255,196,94,.62)", "rgba(255,110,120,.3)"],
    blend: "soft-light",
  },
  {
    id: "love",
    label: "Pyaar",
    kind: "hearts",
    light: ["rgba(255,120,160,.6)", "rgba(150,40,110,.4)"],
    blend: "soft-light",
  },
  {
    id: "moon",
    label: "Sukoon",
    kind: "stars",
    light: ["rgba(170,150,255,.55)", "rgba(20,14,70,.5)"],
    blend: "soft-light",
  },
  {
    id: "clouds",
    label: "Uljhan",
    kind: "stars",
    light: ["rgba(190,196,214,.6)", "rgba(70,70,96,.5)"],
    blend: "multiply",
  },
  { id: "rain", label: "Udaas", kind: "rain", light: ["rgba(90,130,190,.62)", "rgba(16,30,70,.6)"], blend: "multiply" },
  {
    id: "storm",
    label: "Naraaz",
    kind: "embers",
    light: ["rgba(255,92,40,.55)", "rgba(90,0,20,.6)"],
    blend: "soft-light",
  },
];

const SHOTS = 3;
const SHOT = { width: 800, height: 800 };
const random = (a: number, b: number) => a + Math.random() * (b - a);
type Bit = { x: number; y: number; size: number; speed: number; sway: number; turn: number };
const newBit = (): Bit => ({
  x: Math.random(),
  y: Math.random(),
  size: random(0.5, 1),
  speed: random(0.5, 1),
  sway: random(0, 6.3),
  turn: random(0, 6.3),
});

function drawBit(c: CanvasRenderingContext2D, kind: Kind, bit: Bit, time: number, w: number) {
  const unit = (w / 100) * bit.size;
  c.save();
  if (kind === "rain") {
    c.strokeStyle = `rgba(215,230,255,${0.2 + bit.size * 0.35})`;
    c.lineWidth = unit * 0.28;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-unit * 1.2, unit * 9);
    c.stroke();
  } else if (kind === "embers" || kind === "stars") {
    const bright = 0.45 + 0.55 * Math.sin(time * (2 + bit.speed * 3) + bit.sway);
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, unit * 2);
    const tone = kind === "stars" ? "225,220,255" : "255,160,70";
    glow.addColorStop(0, `rgba(255,255,255,${bright})`);
    glow.addColorStop(0.25, `rgba(${tone},${bright * 0.8})`);
    glow.addColorStop(1, `rgba(${tone},0)`);
    c.fillStyle = glow;
    c.fillRect(-unit * 2, -unit * 2, unit * 4, unit * 4);
  } else {
    c.rotate(Math.sin(time * bit.speed + bit.turn) * 0.8 + (kind === "petals" ? bit.turn : 0));
    const s = unit * 1.9;
    const shade = c.createLinearGradient(0, -s, 0, s);
    shade.addColorStop(0, kind === "petals" ? "#e23a5f" : "#ff86a8");
    shade.addColorStop(1, kind === "petals" ? "#7a0d28" : "#d11f52");
    c.fillStyle = shade;
    c.beginPath();
    if (kind === "petals") {
      c.scale(0.4 + 0.6 * Math.abs(Math.sin(time * bit.speed + bit.sway)), 1);
      c.moveTo(0, s);
      c.bezierCurveTo(-s * 1.2, s * 0.2, -s * 0.8, -s, -s * 0.1, -s * 0.8);
      c.bezierCurveTo(s * 0.8, -s * 1.1, s * 1.1, s * 0.2, 0, s);
    } else {
      c.moveTo(0, s);
      c.bezierCurveTo(-s * 2, -s * 0.3, -s, -s * 1.6, 0, -s * 0.5);
      c.bezierCurveTo(s, -s * 1.6, s * 2, -s * 0.3, 0, s);
    }
    c.fill();
  }
  c.restore();
}

/** One frame: the camera as a mirror, the mood's light, and its weather. Filters are avoided: Safari has none. */
function drawFrame(
  c: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  mood: Mood,
  bits: Bit[],
  time: number,
  step: number,
) {
  const { width: w, height: h } = c.canvas;
  const side = Math.min(video.videoWidth, video.videoHeight);
  c.save();
  c.translate(w, 0);
  c.scale(-1, 1);
  c.drawImage(video, (video.videoWidth - side) / 2, (video.videoHeight - side) / 2, side, side, 0, 0, w, h);
  c.restore();

  c.save();
  c.globalCompositeOperation = mood.blend;
  const light = c.createLinearGradient(0, 0, w * 0.5, h);
  light.addColorStop(0, mood.light[0]);
  light.addColorStop(1, mood.light[1]);
  c.fillStyle = light;
  c.fillRect(0, 0, w, h);
  c.restore();
  const edge = c.createRadialGradient(w / 2, h * 0.46, w * 0.34, w / 2, h / 2, w * 0.78);
  edge.addColorStop(0, "rgba(10,2,8,0)");
  edge.addColorStop(1, "rgba(10,2,8,.72)");
  c.fillStyle = edge;
  c.fillRect(0, 0, w, h);

  const up = mood.kind === "embers" || mood.kind === "hearts";
  const pace = mood.kind === "rain" ? 1.5 : mood.kind === "stars" ? 0.015 : 0.12;
  for (const bit of bits) {
    bit.y += (up ? -1 : 1) * bit.speed * pace * step;
    bit.x += Math.sin(time * bit.speed + bit.sway) * (mood.kind === "rain" ? 0 : 0.03) * step;
    if (bit.y > 1.1 || bit.y < -0.12) Object.assign(bit, newBit(), { y: up ? 1.08 : -0.1 });
    c.save();
    c.translate(bit.x * w, bit.y * h);
    drawBit(c, mood.kind, bit, time, w);
    c.restore();
  }
}

/** The three photos on one strip with the mood, the date and the time. */
function makeStrip(shots: HTMLCanvasElement[], mood: Mood) {
  const strip = document.createElement("canvas");
  const edge = 44;
  const gap = 24;
  strip.width = SHOT.width + edge * 2;
  strip.height = edge + (SHOT.height + gap) * shots.length + 150;
  const c = strip.getContext("2d")!;
  const paper = c.createLinearGradient(0, 0, strip.width, strip.height);
  paper.addColorStop(0, "#4b0f28");
  paper.addColorStop(1, "#14060f");
  c.fillStyle = paper;
  c.fillRect(0, 0, strip.width, strip.height);
  c.strokeStyle = "#d8a657";
  c.lineWidth = 3;
  c.strokeRect(16, 16, strip.width - 32, strip.height - 32);
  shots.forEach((shot, i) => {
    const y = edge + i * (SHOT.height + gap);
    c.drawImage(shot, edge, y);
    c.strokeStyle = "#f7c873";
    c.lineWidth = 2;
    c.strokeRect(edge, y, SHOT.width, SHOT.height);
  });
  c.textAlign = "center";
  c.fillStyle = "#ffe7a8";
  c.font = "italic 600 58px Georgia, serif";
  c.fillText(`Aaj ka mood: ${mood.label}`, strip.width / 2, strip.height - 92);
  c.fillStyle = "#e6cfd8";
  c.font = "28px Arial, sans-serif";
  const now = new Date().toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" });
  c.fillText(now, strip.width / 2, strip.height - 44);
  return strip.toDataURL("image/jpeg", 0.84);
}

export function MoodBooth({
  mood: firstMood,
  canSend,
  onAdd,
  onClose,
}: {
  mood?: string;
  /** Whether this page can email its owner. If not, the strip can only be saved. */
  canSend: boolean;
  onAdd: (photo: string, mood: string) => void;
  onClose: () => void;
}) {
  const [moodId, setMoodId] = useState(() => MOODS.find((m) => m.id === firstMood)?.id ?? MOODS[0].id);
  const [stage, setStage] = useState<"start" | "opening" | "live" | "counting" | "done">("start");
  const [count, setCount] = useState(0);
  const [taken, setTaken] = useState(0);
  const [strip, setStrip] = useState("");
  const [error, setError] = useState("");
  const [flash, setFlash] = useState(0);
  const view = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const closed = useRef(false);
  const mood = MOODS.find((m) => m.id === moodId)!;
  const current = useRef(mood);
  useEffect(() => {
    current.current = mood;
  });

  const stopCamera = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  }, []);
  useEffect(() => {
    closed.current = false;
    // Switching to another app or tab turns the camera off
    const onHide = () => {
      if (!document.hidden || !stream.current) return;
      stopCamera();
      setStage("start");
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      closed.current = true;
      stopCamera();
    };
  }, [stopCamera]);

  async function openCamera() {
    setError("");
    setStrip("");
    setTaken(0);
    setStage("opening");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new DOMException("", "NotFoundError");
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false,
      });
      // Closed while the browser was asking
      if (closed.current || !video.current) return media.getTracks().forEach((t) => t.stop());
      stream.current = media;
      video.current.srcObject = media;
      await video.current.play();
      setStage("live");
    } catch (err) {
      stopCamera();
      if (closed.current) return;
      setStage("start");
      setError(
        (err as DOMException).name === "NotAllowedError"
          ? "Camera ki permission nahi mili. Koi baat nahi, aap bina photo ke bhi jawab bhej sakti hain."
          : "Is phone ya browser mein camera nahi khul paaya.",
      );
    }
  }

  // The live picture
  const running = stage === "live" || stage === "counting";
  useEffect(() => {
    if (!running) return;
    const c = view.current?.getContext("2d");
    const v = video.current;
    if (!c || !v) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const bits = Array.from({ length: calm ? 14 : 46 }, newBit);
    let frame = 0;
    let last = performance.now();
    const draw = (now: number) => {
      const step = calm ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      if (v.videoWidth) drawFrame(c, v, current.current, bits, calm ? 1 : now / 1000, step);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [running]);

  // 3, 2, 1, photo: three times
  useEffect(() => {
    if (stage !== "counting") return;
    let stopped = false;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    async function run() {
      const shots: HTMLCanvasElement[] = [];
      for (let i = 0; i < SHOTS; i++) {
        for (let n = 3; n > 0; n--) {
          setCount(n);
          await wait(850);
          if (stopped) return;
        }
        setCount(0);
        const shot = document.createElement("canvas");
        shot.width = SHOT.width;
        shot.height = SHOT.height;
        if (!view.current) return;
        shot.getContext("2d")!.drawImage(view.current, 0, 0, SHOT.width, SHOT.height);
        shots.push(shot);
        setTaken(i + 1);
        setFlash((f) => f + 1);
        await wait(650);
        if (stopped) return;
      }
      stopCamera();
      setStrip(makeStrip(shots, current.current));
      setStage("done");
    }
    void run();
    return () => {
      stopped = true;
      setCount(0);
    };
  }, [stage, stopCamera]);

  return (
    <VisitorDialog title="Aaj ka mood, abhi" onClose={onClose}>
      {/* Only feeds the canvas. Not display:none, which would stop it on some phones */}
      <video ref={video} playsInline muted aria-hidden className="pointer-events-none absolute size-px opacity-0" />

      {stage === "done" ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={strip}
            alt={`Teen photos ki strip. Mood: ${mood.label}`}
            className="mx-auto max-h-[58dvh] rounded-lg shadow-2xl"
          />
          <p className="mt-3 text-center text-sm leading-6 text-[#e6cfd8]">
            Yeh photo sirf aapke phone mein hai. Aapke bheje bina kahin nahi jaayegi.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={openCamera} className={visitorButton.line}>
              <RotateCcw size={16} aria-hidden /> Dobara
            </button>
            <a href={strip} download="aaj-ka-mood.jpg" className={visitorButton.line}>
              <Download size={16} aria-hidden /> Save
            </a>
            {canSend && (
              <button
                type="button"
                onClick={() => onAdd(strip, mood.label)}
                className={cn(visitorButton.gold, "col-span-2")}
              >
                <Check size={17} aria-hidden /> Apne jawab mein jodiye
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_35%,#5a1430,#14060f)]">
            <canvas
              ref={view}
              width={SHOT.width}
              height={SHOT.height}
              aria-label="Camera"
              className={cn("size-full", !running && "opacity-0")}
            />
            {!running && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-7 text-center">
                <Camera size={40} strokeWidth={1.4} className="text-[#f7c873]" aria-hidden />
                <p className="text-sm leading-6 text-[#f3e1e8]">
                  Camera sirf aapki ijaazat se khulega aur teesri photo ke baad band ho jaayega. Koi photo apne aap nahi
                  bheji jaati.
                </p>
              </div>
            )}
            {count > 0 && (
              <span
                key={`${taken}-${count}`}
                aria-live="assertive"
                className="absolute inset-0 flex animate-fade-in items-center justify-center font-serif text-[150px] leading-none text-white drop-shadow-[0_4px_24px_rgba(0,0,0,.7)]"
              >
                {count}
              </span>
            )}
            {flash > 0 && running && (
              <span
                key={flash}
                className="pointer-events-none absolute inset-0 animate-[booth-flash_.6s_ease-out_both] bg-white"
              />
            )}
            {running && (
              <span className="absolute top-3 right-3 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold tabular-nums">
                {taken} / {SHOTS}
              </span>
            )}
          </div>

          <div role="group" aria-label="Mood chuniye" className="mt-4 flex flex-wrap justify-center gap-2">
            {MOODS.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={m.id === moodId}
                disabled={stage === "counting"}
                onClick={() => setMoodId(m.id)}
                className={cn(
                  "min-h-11 rounded-full border px-4 text-sm font-medium transition-colors disabled:opacity-60",
                  m.id === moodId
                    ? "border-[#f0c877] bg-[#f0c877] text-[#35081a]"
                    : "border-white/25 text-[#fff4ea] hover:bg-white/10",
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          {error && (
            <p role="alert" className="mt-4 text-center text-sm leading-6 text-[#ffc2cf]">
              {error}
            </p>
          )}
          <button
            type="button"
            disabled={stage === "opening" || stage === "counting"}
            onClick={() => (stage === "live" ? (setTaken(0), setStage("counting")) : void openCamera())}
            className={cn(visitorButton.gold, "mt-5 w-full")}
          >
            <Camera size={18} aria-hidden />
            {stage === "start" && "Camera kholiye"}
            {stage === "opening" && "Camera khul raha hai…"}
            {stage === "live" && "3 photos lijiye"}
            {stage === "counting" && "Muskuraiye…"}
          </button>
        </>
      )}
    </VisitorDialog>
  );
}
