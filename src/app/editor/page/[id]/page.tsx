import { redirect } from "next/navigation";

// Pages are edited like everyone's: their details only. Designs are changed in the template editor.
// This address stays for old bookmarks.
export default async function OldPageEditor({ params }: { params: Promise<{ id: string }> }) {
  redirect(`/my-videos/${encodeURIComponent((await params).id)}/edit`);
}
