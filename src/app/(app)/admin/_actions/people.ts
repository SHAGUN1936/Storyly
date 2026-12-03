"use server";

// Admin → Users and Admin → Pages: add accounts, change roles, remove accounts, remove any page.
// Only the super admin adds accounts. Nobody can change or delete their own account or the super admin's here,
// so the panel can't be locked out.

import { z } from "zod";
import { refreshPages } from "@/lib/action";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLES } from "@/lib/roles";
import { toId } from "@/lib/utils";
import { signupSchema } from "@/lib/validators";

const roleSchema = z.enum(["user", "builder", "admin"]);
const newUserSchema = signupSchema.extend({ role: roleSchema });

type Result = { ok: boolean; message: string };

/** Makes an account with a password the super admin hands over. Nobody is signed in or emailed. */
export async function createUser(input: z.input<typeof newUserSchema>): Promise<Result> {
  const admin = await requireAdmin();
  if (admin.role !== "superadmin") return { ok: false, message: "Only the super admin can add accounts." };
  const parsed = newUserSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the details." };
  const { name, email, password, role } = parsed.data;
  if (await db.user.findUnique({ where: { email }, select: { id: true } }))
    return { ok: false, message: "An account with this email already exists." };
  await db.user.create({ data: { name, email, role, password: await hashPassword(password) } });
  refreshPages();
  return { ok: true, message: "Account added" };
}

/** Gives a role to one or several accounts. Your own and the super admin's are left as they are. */
export async function setRoles(userIds: string[], role: string): Promise<Result> {
  const admin = await requireAdmin();
  const parsed = z
    .object({ userIds: z.array(z.string()).min(1).max(500), role: roleSchema })
    .safeParse({ userIds, role });
  const ids = parsed.success ? parsed.data.userIds.filter((id) => toId(id) && id !== admin.id) : [];
  if (!parsed.success || !ids.length) return { ok: false, message: "Choose someone else and a role." };
  const { count } = await db.user.updateMany({ where: { id: { in: ids }, role: { not: "superadmin" } }, data: { role: parsed.data.role } });
  refreshPages();
  const label = ROLES.find((r) => r.value === parsed.data.role)!.label;
  return { ok: true, message: count === 1 ? `Role changed to ${label}` : `${count} accounts changed to ${label}` };
}

/** Deletes an account together with its pages and community templates. */
export async function deleteUser(userId: string) {
  const admin = await requireAdmin();
  if (userId === admin.id || !toId(userId)) return;
  const target = await db.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!target || target.role === "superadmin") return;
  await db.page.deleteMany({ where: { userId } });
  await db.builderTemplate.deleteMany({ where: { builderId: userId } });
  await db.template.updateMany({ where: { createdById: userId }, data: { createdById: null } });
  await db.user.delete({ where: { id: userId } });
  refreshPages();
}

/** Removes any user's page. Its share link stops working. */
export async function deleteAnyPage(pageId: string) {
  await requireAdmin();
  if (!toId(pageId)) return;
  await db.page.delete({ where: { id: pageId } });
  refreshPages();
}
