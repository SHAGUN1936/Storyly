// What each account role may do. Only what the app really allows is listed.

export const ROLES = [
  { value: "user", label: "User", can: "Makes pages from published templates and changes their details." },
  {
    value: "builder",
    label: "Builder",
    can: "A creator: may add community templates through the builder API. There is no creator screen in the app yet.",
  },
  {
    value: "admin",
    label: "Admin",
    can: "Full control: this panel, the template editor, drafts, all users and all pages. Give it only to people you trust.",
  },
] as const;

/** The roles the panel can give. */
export type RoleValue = (typeof ROLES)[number]["value"];

/**
 * Every role an account can have. The super admin is an admin who may also add accounts, and whom no other
 * admin can change or delete. The panel can't give this role: it is set in the database.
 */
export type AccountRole = RoleValue | "superadmin";

/** True for admins and the super admin. */
export const isAdmin = (role: string | null | undefined) => role === "admin" || role === "superadmin";
