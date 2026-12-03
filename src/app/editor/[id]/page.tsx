import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NewTemplateEditor, SimpleTemplateEditor } from "@/components/page-editor/editors";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { isBuiltHere } from "@/lib/editor/new-story";
import { isSiteStructure } from "@/lib/site-template";
import { toId } from "@/lib/utils";

export const metadata: Metadata = { title: "Template editor" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string; full?: string }> };

// Full-screen template editor (no site or admin chrome). Admins only: pages made from templates use their own,
// details-only editor. The advanced editor (Insert, Layers, Pages and so on) opens for templates built here,
// for a template that was just imported (?new=1) and when asked for (?full=1). Others open in the simple one.
export default async function EditorPage({ params, searchParams }: Props) {
  await requireAdmin();
  const asked = await searchParams;
  const id = toId((await params).id);
  const template = id ? await db.template.findUnique({ where: { id } }) : null;
  if (!template || !isSiteStructure(template.structure)) notFound();

  const advanced = asked.new === "1" || asked.full === "1" || isBuiltHere(template.structure.document);
  const Editor = advanced ? NewTemplateEditor : SimpleTemplateEditor;

  return (
    <Editor
      template={{
        id: template.id,
        name: template.name,
        category: template.category,
        description: template.description ?? "",
        thumbnailUrl: template.thumbnailUrl ?? "",
        published: template.published,
        document: template.structure.document,
      }}
    />
  );
}
