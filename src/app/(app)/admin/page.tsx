import {
  ArrowRight,
  FileText,
  HelpCircle,
  Inbox,
  LayoutTemplate,
  Plus,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeader } from "@/components/admin/admin-ui";
import { ButtonLink } from "@/components/ui/button";
import { Card, IconBadge } from "@/components/ui/card";
import { TEMPLATE_CATEGORIES } from "@/lib/constants";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Overview" };

const CARD = "group rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs transition-colors hover:border-zinc-400";

export default async function AdminOverviewPage() {
  const since = new Date(Date.now() - 7 * 864e5);
  const [users, newUsers, templates, pages, published, newPages, feedback, faqs] =
    await Promise.all([
      db.user.count(),
      db.user.count({ where: { createdAt: { gte: since } } }),
      db.template.findMany({ select: { category: true, published: true } }),
      db.page.count(),
      db.page.count({ where: { status: "completed" } }),
      db.page.count({ where: { createdAt: { gte: since } } }),
      db.feedback.count({ where: { createdAt: { gte: since } } }),
      db.faq.count(),
    ]);

  const live = templates.filter((t) => t.published).length;
  const numbers = [
    { label: "Users", value: users, note: `${newUsers} new this week`, href: "/admin/users", icon: Users },
    {
      label: "Pages made",
      value: pages,
      note: `${published} published, ${newPages} this week`,
      href: "/admin/pages",
      icon: FileText,
    },
    {
      label: "Templates",
      value: templates.length,
      note: `${live} live, ${templates.length - live} drafts`,
      href: "/admin/templates",
      icon: LayoutTemplate,
    },
    { label: "Feedback", value: feedback, note: "received this week", href: "/admin/feedback", icon: Inbox },
  ];

  const website = [
    {
      label: "FAQs",
      href: "/admin/website/faqs",
      icon: HelpCircle,
      note: faqs ? `${faqs} saved` : "Showing starting content",
    },
  ];

  return (
    <>
      <AdminHeader
        title="Overview"
        description="Your platform at a glance."
        actions={
          <ButtonLink href="/admin/templates/new" icon={<Plus size={16} />}>
            Create a template
          </ButtonLink>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {numbers.map(({ label, value, note, href, icon: Icon }) => (
          <Link key={label} href={href} className={CARD}>
            <div className="flex items-center justify-between">
              <IconBadge>
                <Icon aria-hidden />
              </IconBadge>
              <ArrowRight size={16} className="text-zinc-400 group-hover:text-zinc-900" aria-hidden />
            </div>
            <p className="mt-4 text-sm text-zinc-500">{label}</p>
            <p className="text-2xl font-semibold text-zinc-900">{value.toLocaleString("en-IN")}</p>
            <p className="mt-1 text-xs text-zinc-500">{note}</p>
          </Link>
        ))}
      </div>

      <h2 className="mt-10 mb-1 font-semibold text-zinc-900">Templates by category</h2>
      <p className="mb-4 text-sm text-zinc-600">A category with nothing live shows an empty tab in the marketplace.</p>
      <Card padding="sm" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATE_CATEGORIES.map((category) => {
          const mine = templates.filter((t) => t.category === category);
          const shown = mine.filter((t) => t.published).length;
          return (
            <Link
              key={category}
              href={`/admin/templates?category=${encodeURIComponent(category)}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-zinc-100 px-3 py-2 text-sm hover:border-zinc-400"
            >
              <span className="font-medium text-zinc-900">{category}</span>
              <span className={shown ? "text-zinc-700" : "text-zinc-400"}>
                {shown} live{mine.length > shown ? `, ${mine.length - shown} draft` : ""}
              </span>
            </Link>
          );
        })}
      </Card>

      <h2 className="mt-10 mb-4 font-semibold text-zinc-900">Website content</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {website.map(({ label, href, icon: Icon, note }) => (
          <Link key={href} href={href} className={CARD}>
            <div className="flex items-center justify-between">
              <IconBadge>
                <Icon aria-hidden />
              </IconBadge>
              <ArrowRight size={16} className="text-zinc-400 group-hover:text-zinc-900" aria-hidden />
            </div>
            <p className="mt-4 font-semibold text-zinc-900">{label}</p>
            <p className="text-sm text-zinc-500">{note}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
