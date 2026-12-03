import { LayoutTemplate, Plus, Upload } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { copyTemplate, removeTemplate, setPublished } from "@/app/(app)/admin/_actions/templates";
import { AdminHeader } from "@/components/admin/admin-ui";
import { CategoryPicker } from "@/components/admin/category-picker";
import { Filters, matches, paginate, Pager, param, type ListParams } from "@/components/admin/list-tools";
import { EmptyState } from "@/components/app/empty-state";
import { CATEGORY_DESIGNS, MiniPage } from "@/components/site/landing/mini-pages";
import { SubmitButton } from "@/components/ui/action-form";
import { ButtonLink } from "@/components/ui/button";
import { TEMPLATE_CATEGORIES } from "@/lib/constants";
import { isBuiltHere } from "@/lib/editor/new-story";
import { isSiteStructure } from "@/lib/site-template";
import { listAllTemplates } from "@/server/templates";

export const metadata: Metadata = { title: "Templates" };

const BASE = "/admin/templates";
const LINK =
  "inline-flex h-9 items-center rounded-lg border border-zinc-200 px-3 text-sm font-medium text-zinc-800 hover:bg-zinc-50";
const BADGE = "absolute top-2 left-2 rounded-full border px-2.5 py-0.5 text-xs font-medium";

export default async function AdminTemplatesPage({ searchParams }: { searchParams: Promise<ListParams> }) {
  const params = await searchParams;
  const [q, category, status] = [param(params, "q"), param(params, "category"), param(params, "status")];
  const all = await listAllTemplates();
  const found = all.filter(
    (t) =>
      matches(q, t.name, t.description, t.category) &&
      (!category || t.category === category) &&
      (!status || t.published === (status === "live")),
  );
  const { shown, ...paging } = paginate(found, param(params, "page"), 24);

  return (
    <>
      <AdminHeader
        title="Templates"
        description={`${all.length} in all, ${all.filter((t) => t.published).length} live.`}
        actions={
          <div className="flex flex-wrap gap-2">
            <ButtonLink href={`${BASE}/import`} variant="secondary" icon={<Upload size={16} />}>
              Import
            </ButtonLink>
            <ButtonLink href={`${BASE}/new`} icon={<Plus size={16} />}>
              Create in editor
            </ButtonLink>
          </div>
        }
      />

      {all.length > 0 && (
        <Filters
          base={BASE}
          search={q}
          placeholder="Search templates"
          selects={[
            {
              name: "category",
              label: "Category",
              value: category,
              options: [
                { value: "", label: "All categories" },
                ...TEMPLATE_CATEGORIES.map((c) => ({ value: c, label: c })),
              ],
            },
            {
              name: "status",
              label: "Status",
              value: status,
              options: [
                { value: "", label: "Live and drafts" },
                { value: "live", label: "Live" },
                { value: "draft", label: "Drafts" },
              ],
            },
          ]}
        />
      )}

      {shown.length === 0 ? (
        <EmptyState
          icon={<LayoutTemplate />}
          title={all.length ? "Nothing matches" : "No templates yet"}
          text={all.length ? "Try another word or clear the filters." : "Create one in the editor, or import a design."}
        />
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-4">
          {shown.map((t) => {
            const structure: unknown = t.structure;
            const site = isSiteStructure(structure) ? structure : null;
            const built = !!site && isBuiltHere(site.document);
            return (
              <li key={t.id} className="flex flex-col rounded-2xl border border-zinc-200 bg-white p-3 shadow-xs">
                <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-zinc-100">
                  {t.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={t.thumbnailUrl} alt="" loading="lazy" className="size-full object-cover" />
                  ) : (
                    <MiniPage
                      design={CATEGORY_DESIGNS[t.category] ?? "single"}
                      className="w-[40%] rounded-lg shadow-lg"
                    />
                  )}
                  <span
                    className={`${BADGE} ${t.published ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 bg-white text-zinc-700"}`}
                  >
                    {t.published ? "Live" : "Draft"}
                  </span>
                </div>
                <p className="mt-3 truncate font-semibold text-zinc-900">{t.name}</p>
                <p className="mb-3 truncate text-xs text-zinc-500">
                  {site ? `${site.slots.length} parts users can change` : "Made in the old builder: it can't be edited"}
                </p>
                <CategoryPicker key={t.category} id={t.id} name={t.name} category={t.category} />
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {site && (
                    <Link href={`/editor/${t.id}`} className={LINK}>
                      Edit
                    </Link>
                  )}
                  {site && !built && (
                    <Link href={`/editor/${t.id}?full=1`} className={LINK} title="Pages, layers, blocks and animations">
                      Advanced
                    </Link>
                  )}
                  <form className="flex flex-wrap gap-1">
                    <SubmitButton
                      variant={t.published ? "secondary" : "primary"}
                      formAction={setPublished.bind(null, t.id, !t.published)}
                    >
                      {t.published ? "Unpublish" : "Publish"}
                    </SubmitButton>
                    <SubmitButton variant="ghost" formAction={copyTemplate.bind(null, t.id)}>
                      Duplicate
                    </SubmitButton>
                    <SubmitButton
                      variant="ghost"
                      formAction={removeTemplate.bind(null, t.id)}
                      confirm={`Delete "${t.name}"? Pages already made from it keep working.`}
                    >
                      Delete
                    </SubmitButton>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Pager base={BASE} query={{ q, category, status }} {...paging} />
    </>
  );
}
