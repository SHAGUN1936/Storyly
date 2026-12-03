import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/admin-ui";
import { UsersTable } from "@/components/admin/users-table";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Users and roles" };

export default async function AdminUsersPage() {
  const admin = await requireAdmin();
  const [users, pageCounts] = await Promise.all([
    db.user.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, email: true, role: true, createdAt: true, googleId: true },
    }),
    db.page.groupBy({ by: ["userId"], _count: { _all: true } }),
  ]);
  const pagesBy = new Map(pageCounts.map((c) => [c.userId, c._count._all]));

  return (
    <>
      <AdminHeader title="Users and roles" description="Choose what each account may do." />
      {/* Names and emails are encrypted in the database, so the list is searched in the browser */}
      <UsersTable
        canAdd={admin.role === "superadmin"}
        users={users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          joined: u.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
          google: !!u.googleId,
          pages: pagesBy.get(u.id) ?? 0,
          isMe: u.id === admin.id,
        }))}
      />
    </>
  );
}
