import Link from "next/link";
import { KeyRound, MailX } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { checkResetToken } from "@/lib/password-reset";

type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string | string[]; status?: string | string[] }>;
};

// Opening the link only shows the form; nothing changes until it's submitted, so mail
// scanners that pre-open links can't use it up.
export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const { token, status: statusParam } = await searchParams;
  const status =
    statusParam === "expired" || statusParam === "invalid"
      ? statusParam
      : typeof token === "string"
        ? await checkResetToken(token)
        : "invalid";

  if (status !== "valid" || typeof token !== "string") {
    return (
      <AuthShell>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-normal text-ink">
          <MailX className="h-6 w-6 text-coral" />
          {status === "expired" ? "This link has expired" : "This link isn't valid"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-ink/70">
          {status === "expired"
            ? "Password reset links last 1 hour."
            : "It may have been used already, or copied incompletely."}{" "}
          Ask for a new link and use the most recent email.
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            href="/forgot-password"
            className="focus-ring rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-moss"
          >
            Send a new link
          </Link>
          <Link
            href="/login"
            className="focus-ring rounded-md border border-ink/15 bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-moss hover:text-moss"
          >
            Sign in
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <h1 className="flex items-center gap-2 text-2xl font-bold tracking-normal text-ink">
        <KeyRound className="h-6 w-6 text-moss" />
        Choose a new password
      </h1>
      <p className="mt-3 text-sm leading-6 text-ink/70">
        At least 8 characters. You&apos;ll be signed out on other devices.
      </p>
      <ResetPasswordForm token={token} />
    </AuthShell>
  );
}
