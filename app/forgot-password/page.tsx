import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { ForgotPasswordForm } from "@/components/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <h1 className="text-2xl font-bold tracking-normal text-ink">Reset your password</h1>
      <p className="mt-2 text-sm leading-6 text-ink/70">
        Enter the email you signed up with and we&apos;ll send you a link to choose a new password.
      </p>
      <ForgotPasswordForm />
      <p className="mt-5 text-center text-sm text-ink/70">
        Remembered it?{" "}
        <Link href="/login" className="font-semibold text-moss hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
