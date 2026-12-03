import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthScreen } from "@/components/auth/auth-screen";
import { getCurrentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";

export const metadata: Metadata = { title: "Create account" };

export default async function SignupPage() {
  const user = await getCurrentUser();
  if (user) redirect(isAdmin(user.role) ? "/admin" : "/studio");
  return <AuthScreen mode="signup" />;
}
