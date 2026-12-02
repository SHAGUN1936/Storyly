import "dotenv/config";
import { parse } from "node-html-parser";
import { db } from "./src/lib/db.ts";
import { MAALKIN_DIARY } from "./src/server/site-import/starter-maalkin-diary.ts";
const ID = "6b10676b44c51dfd726a9d83", action = process.argv[2];
const SYNC: [string, string][] = [["style", ".film :is(img,video)"], ["script", "// ---------- Photos that are really videos ----------"]];
const blockOf = (html: string, tag: string, marker: string) => [...html.matchAll(/<(style|script)\b([^>]*)>([\s\S]*?)<\/\1>/g)].find((m) => m[1] === tag && m[3].includes(marker));
const page = await db.page.findUnique({ where: { id: ID } });
const custom = page!.customizations as any;
const original: string = custom.structureSnapshot.document;
let doc = original;
for (const [tag, marker] of SYNC) {
  const want = blockOf(MAALKIN_DIARY, tag, marker)!, have = blockOf(doc, tag, marker)!;
  const a = new Set(want[3].split("\n").map((l) => l.trim())), b = have[3].split("\n").map((l) => l.trim());
  const onlyPage = b.filter((l) => !a.has(l));
  console.log(tag, have[3].length, "->", want[3].length, "lines only in page:", onlyPage.length);
  if (tag === "style") onlyPage.forEach((l) => console.log("   ", l.slice(0, 110)));
  doc = doc.slice(0, have.index!) + `<${tag}${want[2]}>` + want[3] + `</${tag}>` + doc.slice(have.index! + have[0].length);
}
doc = doc.replace('<div class="popup" aria-label=', '<div class="popup has-photo" aria-label=');
const opts = { comment: true, blockTextElements: { script: true, style: true, noscript: true } } as const;
const content = (html: string) => {
  const root = parse(html, opts);
  const read = (s: string, f: (e: any) => unknown) => root.querySelectorAll(s).map(f);
  return JSON.stringify([
    read("[data-storyly-slot]", (e) => [e.getAttribute("data-storyly-slot"), e.innerHTML, e.getAttribute("src"), e.getAttribute("style"), e.getAttribute("data-storyly-video-src")]),
    read("[data-storyly-recipient]", (e) => e.innerHTML),
    read("[data-storyly-feature]", (e) => [e.getAttribute("data-storyly-feature"), e.hasAttribute("data-storyly-hidden")]),
    read("[data-storyly-music]", (e) => e.getAttribute("data-storyly-music")),
    read("img[data-storyly-media]", (e) => [e.getAttribute("src"), e.getAttribute("data-storyly-video-src")]),
  ]);
};
const same = content(original) === content(doc);
console.log({ sameContent: same, status: page!.status, updatedAt: page!.updatedAt?.toISOString(), changed: doc !== original });
if (action === "apply" && same) {
  const r = await db.page.updateMany({ where: { id: ID, updatedAt: page!.updatedAt! }, data: { customizations: { ...custom, structureSnapshot: { ...custom.structureSnapshot, document: doc } } as never } });
  const saved = await db.page.findUnique({ where: { id: ID } });
  console.log({ rowsUpdated: r.count, exact: (saved!.customizations as any).structureSnapshot.document === doc });
}
await db.$disconnect();
