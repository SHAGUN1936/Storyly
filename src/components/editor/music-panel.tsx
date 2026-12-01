"use client";

// The page's one song: upload it or search for it, then choose the part and how loud it is.
// Pages with a song setting keep it there. Others keep it on their music button, which is added with the first song.

import { SongPicker } from "@/components/app/song-picker";
import { BLOCKS } from "@/lib/editor/blocks";
import { INPUT_ATTR, MUSIC_ATTR as MUSIC } from "@/lib/site-template";
import { useEditor } from "./editor-context";

export function MusicPanel() {
  const { doc, commit, onSongStep } = useEditor();
  if (!doc) return null;
  const setting = doc.querySelector<HTMLElement>(`[${INPUT_ATTR}="song"]`);
  const button = doc.querySelector(`[${MUSIC}]`);
  const value = (setting ? setting.textContent : button?.getAttribute(MUSIC))?.trim() ?? "";

  function save(song: string) {
    if (!doc) return;
    if (setting) setting.textContent = song;
    if (!button && song) {
      const block = doc.createElement("template");
      block.innerHTML = BLOCKS.find((b) => b.id === "music")!.html;
      doc.body.append(block.content);
    }
    doc.querySelectorAll(`[${MUSIC}]`).forEach((el) => el.setAttribute(MUSIC, song));
    commit("song");
  }

  return (
    <div className="space-y-3 p-4">
      <p className="text-xs leading-5 text-zinc-500">
        One song for the whole page. It repeats, and visitors can pause it with the music button.
      </p>
      <SongPicker value={value} onChange={save} onStep={onSongStep} />
    </div>
  );
}
