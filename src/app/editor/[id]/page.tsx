import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NewTemplateEditor, SimpleTemplateEditor } from "@/components/page-editor/editors";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { isSiteStructure } from "@/lib/site-template";
import { toId } from "@/lib/utils";

export const metadata: Metadata = { title: "Template editor" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> };

// Full-screen template editor (no site or admin chrome). Admins only.
// Only a template that was just created (?new=1) opens in the advanced editor, with Insert, Layers and so on.
export default async function EditorPage({ params, searchParams }: Props) {
  await requireAdmin();
  const Editor = (await searchParams).new === "1" ? NewTemplateEditor : SimpleTemplateEditor;
  const id = toId((await params).id);
  const template = id ? await db.template.findUnique({ where: { id } }) : null;
  if (!template || !isSiteStructure(template.structure)) notFound();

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
