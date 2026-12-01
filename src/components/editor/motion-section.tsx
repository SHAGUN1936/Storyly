"use client";

// Inspector sections for movement: how the element arrives, how its text arrives, and what it does under the mouse.

import { Play } from "lucide-react";
import { ANIM, clearAnimation, play, readSeconds, setTrigger, triggerOf, writeSeconds } from "@/lib/editor/animate";
import { isTextElement } from "@/lib/editor/dom";
import { ANIMATIONS, EASINGS, HOVER_EFFECTS, isLoop, TEXT_EFFECTS } from "@/lib/editor/runtime";
import { PanelSection, Row, Segmented, SelectInput, Slider } from "./controls";
import { useEditor } from "./editor-context";

export function MotionSection({ el }: { el: HTMLElement }) {
  const { commit } = useEditor();
  const anim = el.getAttribute(ANIM) ?? "";
  const trigger = triggerOf(el);
  const loop = isLoop(anim);

  const setAttr = (name: string) => (value: string) => {
    if (value) el.setAttribute(name, value);
    else el.removeAttribute(name);
    commit();
  };
  const setVar = (name: string, value: string) => {
    if (value) el.style.setProperty(name, value);
    else el.style.removeProperty(name);
    commit(name);
  };

  return (
    <PanelSection title="Animation">
      <Row label="Arrives">
        <SelectInput
          label="Animation"
          value={anim}
          options={[{ value: "", label: "None" }, ...ANIMATIONS.map((a) => ({ value: a.id, label: a.label }))]}
          onChange={(v) => {
            if (v) el.setAttribute(ANIM, v);
            else clearAnimation(el);
            commit();
            if (v) play([el]);
          }}
        />
      </Row>
      {anim && (
        <>
          <Segmented
            value={trigger}
            onChange={(v) => {
              setTrigger(el, v);
              commit();
            }}
            options={[
              { value: "load", label: "Open" },
              { value: "scroll", label: "Scroll" },
              { value: "hover", label: "Hover" },
              { value: "click", label: "Click" },
            ]}
          />
          {(trigger !== "scroll" || loop) && (
            <Row label="Duration">
              <Slider
                label="Duration"
                value={readSeconds(el, "--sl-dur", loop ? 1.6 : 0.8)}
                min={0.2}
                max={6}
                step={0.1}
                onChange={(v) => {
                  writeSeconds(el, "--sl-dur", v);
                  commit("--sl-dur");
                }}
                format={(v) => `${v}s`}
              />
            </Row>
          )}
          {trigger === "load" && (
            <Row label="Delay">
              <Slider
                label="Delay"
                value={readSeconds(el, "--sl-delay", 0)}
                min={0}
                max={10}
                step={0.1}
                onChange={(v) => {
                  writeSeconds(el, "--sl-delay", v);
                  commit("--sl-delay");
                }}
                format={(v) => `${v}s`}
              />
            </Row>
          )}
          {!loop && (
            <Row label="Feel">
              <SelectInput
                label="Feel"
                value={el.style.getPropertyValue("--sl-ease").trim()}
                options={EASINGS}
                onChange={(v) => {
                  setVar("--sl-ease", v);
                  play([el]);
                }}
              />
            </Row>
          )}
          {!loop && trigger !== "scroll" && (
            <Row label="Repeat">
              <SelectInput
                label="Repeat"
                value={el.style.getPropertyValue("--sl-repeat").trim()}
                options={[
                  { value: "", label: "Once" },
                  { value: "2", label: "2 times" },
                  { value: "3", label: "3 times" },
                  { value: "infinite", label: "Forever" },
                ]}
                onChange={(v) => setVar("--sl-repeat", v)}
              />
            </Row>
          )}
          <button
            type="button"
            onClick={() => play([el])}
            className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-zinc-900"
          >
            <Play size={13} aria-hidden /> Play
          </button>
        </>
      )}
      {isTextElement(el) && (
        <Row label="Text">
          <SelectInput
            label="Text effect"
            value={el.getAttribute("data-storyly-text") ?? ""}
            options={TEXT_EFFECTS}
            onChange={setAttr("data-storyly-text")}
          />
        </Row>
      )}
      <Row label="On hover">
        <SelectInput
          label="On hover"
          value={el.getAttribute("data-storyly-hover") ?? ""}
          options={HOVER_EFFECTS}
          onChange={setAttr("data-storyly-hover")}
        />
      </Row>
    </PanelSection>
  );
}
