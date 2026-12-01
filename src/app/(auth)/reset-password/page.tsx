import type { Metadata } from "next";
import { ResetPasswordScreen } from "@/components/auth/password-forms";
import { isResetLinkValid } from "@/lib/password-reset";

// The address holds the link's secret: it must not reach other sites or search engines
export const metadata: Metadata = {
  title: "Choose a new password",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ token?: string | string[] }> };

export default async function ResetPasswordPage({ searchParams }: Props) {
  const { token } = await searchParams;
  const valid = typeof token === "string" && token.length <= 2000 && (await isResetLinkValid(token));
  return <ResetPasswordScreen token={valid ? token : ""} valid={valid} />;
}
