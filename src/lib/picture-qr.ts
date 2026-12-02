// Draws a QR code with a picture showing all through it, on a card with the recipient's name. Browser only.
//
// How it stays easy to scan: scanners read the middle of each small square, so every square has a dark or light dot
// there, and the picture shows around the dots. Where the picture is already as dark or light as needed, the dot is
// smaller. The parts scanners use to find the code (three corners, the small
// squares and the lines between them) are solid, with a clear border around everything. It also uses the
// strongest error correction that fits (see makeCode). Changing any of these sizes or colours? Test it with real scanners, small, blurred and at an angle.

import QRCode from "qrcode";

/** Pixels per square of the code. */
const CELL = 24;
/** Clear squares around the code (the QR standard asks for 4). */
const BORDER = 4;
/** How much of its square a dot covers, across: where the picture already fits, and where it is the opposite. */
const SMALL_DOT = 0.34;
const LARGE_DOT = 0.6;
const PAPER = "#fbf7ef";

type Colour = [r: number, g: number, b: number];
const css = ([r, g, b]: Colour, alpha = 1) => `rgba(${r},${g},${b},${alpha})`;

function loadPicture(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // a picture without this permission can't be drawn and downloaded
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("The picture could not be loaded."));
    img.src = src;
  });
}

/** The picture's own colour, made dark enough to stand out on every light square. */
function inkFrom(picture: HTMLImageElement): Colour {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 12;
  const c = canvas.getContext("2d")!;
  c.drawImage(picture, 0, 0, 12, 12);
  const { data } = c.getImageData(0, 0, 12, 12);
  const sum = [0, 0, 0];
  let weight = 0;
  for (let i = 0; i < data.length; i += 4) {
    // Colourful parts count more than grey ones
    const k = 8 + Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]);
    for (let n = 0; n < 3; n++) sum[n] += data[i + n] * k;
    weight += k;
  }
  const [r, g, b] = sum.map((v) => v / weight);
  const dark = Math.min(1, 30 / (0.2126 * r + 0.7152 * g + 0.0722 * b || 1));
  return [Math.round(r * dark), Math.round(g * dark), Math.round(b * dark)];
}

/**
 * Codes above version 6 get extra solid squares, one of them in the middle of the picture. So this uses the strongest
 * error correction that stays within version 6, but never the weakest level. Very long links go above it.
 */
function makeCode(url: string) {
  for (const errorCorrectionLevel of ["H", "Q", "M"] as const) {
    const code = QRCode.create(url, { errorCorrectionLevel });
    if (code.version <= 6) return code;
  }
  return QRCode.create(url, { errorCorrectionLevel: "H" });
}

/** Card options people can choose. Empty text hides that line. */
export type QrLook = {
  /** A dark colour like "#1e3a8a"; leave out to take it from the picture. */
  ink?: string;
  /** The big line. Leave out for "For <name>". */
  title?: string;
  /** The small line. Leave out for "Scan to open". */
  caption?: string;
};

const fromHex = (hex: string): Colour => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Colour;

/** Draws the code and returns it as a PNG data address. Fails if the picture can't be used. */
export async function drawPictureQr({
  url,
  picture: src,
  name,
  look = {},
}: {
  url: string;
  picture: string;
  name: string;
  look?: QrLook;
}) {
  const picture = await loadPicture(src);
  const { modules } = makeCode(url);
  const count = modules.size;
  const side = count * CELL;
  const edge = BORDER * CELL;
  const width = side + edge * 2;
  const title = (look.title ?? (name ? `For ${name}` : "")).trim();
  const caption = (look.caption ?? "Scan to open").trim();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = width + (title ? 100 : 0) + (caption ? 90 : 0);
  const c = canvas.getContext("2d");
  if (!c) throw new Error("This browser can't draw the QR code.");
  const ink = look.ink && /^#[0-9a-f]{6}$/i.test(look.ink) ? fromHex(look.ink) : inkFrom(picture);

  c.fillStyle = PAPER;
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.translate(edge, edge);

  // The picture fills the code, cut to a square around its middle
  const part = Math.min(picture.naturalWidth, picture.naturalHeight);
  c.drawImage(
    picture,
    (picture.naturalWidth - part) / 2,
    (picture.naturalHeight - part) * 0.42,
    part,
    part,
    0,
    0,
    side,
    side,
  );

  // How bright the picture is in each square, 0 to 255
  const tiny = document.createElement("canvas");
  tiny.width = tiny.height = count;
  const t = tiny.getContext("2d")!;
  t.imageSmoothingQuality = "high";
  t.drawImage(canvas, edge, edge, side, side, 0, 0, count, count);
  const seen = t.getImageData(0, 0, count, count).data;
  const brightness = (row: number, col: number) => {
    const i = (row * count + col) * 4;
    return 0.2126 * seen[i] + 0.7152 * seen[i + 1] + 0.0722 * seen[i + 2];
  };

  const inCorner = (row: number, col: number) =>
    (row < 8 && col < 8) || (row < 8 && col >= count - 8) || (row >= count - 8 && col < 8);
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (inCorner(row, col)) continue;
      const dark = !!modules.get(row, col);
      const x = col * CELL;
      const y = row * CELL;
      if (modules.isReserved(row, col)) {
        c.fillStyle = dark ? css(ink) : PAPER;
        c.fillRect(x, y, CELL, CELL);
        continue;
      }
      // 0: the picture is already right here. 1: it is the opposite
      const light = brightness(row, col);
      const wrong = Math.min(1, Math.max(0, dark ? (light - 45) / 110 : (225 - light) / 120));
      // A light tint helps scanners that average the whole square
      c.fillStyle = dark ? css(ink, 0.2 * wrong) : `rgba(251,247,239,${0.26 * wrong})`;
      c.fillRect(x, y, CELL, CELL);
      c.fillStyle = dark ? css(ink) : PAPER;
      c.beginPath();
      const size = CELL * (SMALL_DOT + (LARGE_DOT - SMALL_DOT) * wrong);
      c.arc(x + CELL / 2, y + CELL / 2, size / 2, 0, Math.PI * 2);
      c.fill();
    }
  }

  // The three corners, rounded. Their proportions (7, 5 and 3 squares) are what scanners look for
  const far = count - 7;
  for (const [row, col] of [
    [0, 0],
    [0, far],
    [far, 0],
  ]) {
    c.fillStyle = PAPER;
    c.fillRect((col ? col - 1 : 0) * CELL, (row ? row - 1 : 0) * CELL, 8 * CELL, 8 * CELL);
    for (const [inset, size, round, colour] of [
      [0, 7, 1.9, css(ink)],
      [1, 5, 1.2, PAPER],
      [2, 3, 0.9, css(ink)],
    ] as const) {
      c.fillStyle = colour;
      c.beginPath();
      c.roundRect((col + inset) * CELL, (row + inset) * CELL, size * CELL, size * CELL, round * CELL);
      c.fill();
    }
  }

  // Who it is for
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = css(ink);
  const below = side + edge; // just under the code's clear border
  if (title) {
    let size = 76;
    do {
      size -= 4;
      c.font = `italic 600 ${size}px Georgia, "Nirmala UI", "Noto Serif Devanagari", serif`;
    } while (size > 34 && c.measureText(title).width > side);
    c.fillText(title, side / 2, below + (caption ? 20 : 40), side);
  }
  if (caption) {
    c.font = "500 27px Inter, system-ui, sans-serif";
    c.globalAlpha = 0.72;
    c.fillText(caption, side / 2, below + (title ? 90 : 30), side);
  }

  return canvas.toDataURL("image/png");
}
