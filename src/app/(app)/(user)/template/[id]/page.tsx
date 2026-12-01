import { redirect } from "next/navigation";
import { toId } from "@/lib/utils";

// Templates open in a popup in the Studio. Older links to a template's own page still work.
export default async function TemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const id = toId((await params).id);
  redirect(id ? `/studio?template=${id}` : "/studio");
}
