// Fonts people can choose for a page. All are on Google Fonts; `hindi` ones also have Devanagari letters.

export const PAGE_FONTS: { name: string; hindi?: boolean }[] = [
  // Elegant
  { name: "Playfair Display" },
  { name: "Cormorant Garamond" },
  { name: "DM Serif Display" },
  { name: "Cinzel" },
  { name: "Lora" },
  { name: "Rozha One", hindi: true },
  { name: "Tiro Devanagari Hindi", hindi: true },
  { name: "Laila", hindi: true },
  // Handwritten and script
  { name: "Great Vibes" },
  { name: "Dancing Script" },
  { name: "Parisienne" },
  { name: "Sacramento" },
  { name: "Allura" },
  { name: "Pacifico" },
  { name: "Caveat" },
  { name: "Kalam", hindi: true },
  { name: "Amita", hindi: true },
  // Clean and playful
  { name: "Poppins", hindi: true },
  { name: "Baloo 2", hindi: true },
  { name: "Mukta", hindi: true },
  { name: "Inter" },
  { name: "Montserrat" },
  { name: "DM Sans" },
  { name: "Quicksand" },
];

export const isPageFont = (name: string) => PAGE_FONTS.some((f) => f.name === name);

/** This older Google Fonts address skips weights a font does not have, instead of failing. */
export const fontStylesheet = (name: string) =>
  `https://fonts.googleapis.com/css?family=${name.replace(/ /g, "+")}:400,500,600,700&display=swap`;
