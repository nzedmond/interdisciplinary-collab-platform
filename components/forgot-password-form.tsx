"use client";

import Link from "next/link";
import { KeyRound, MailCheck } from "lucide-react";
import { useActionState } from "react";
import { forgotPasswordAction, type ForgotPasswordState } from "@/lib/auth-actions";

const inputClass = "focus-ring mt-1 w-full rounded-md border border-ink/15 bg-white px-3 py-2 text-sm text-ink";

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState<ForgotPasswordState, FormData>(forgotPasswordAction, {});

  if (state.sentTo) {
    return (
      <div className="mt-6 space-y-4">
        <div className="flex gap-3 rounded-md border border-moss/30 bg-moss/10 p-4">
          <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-moss" />
          <div className="text-sm leading-6 text-ink">
            <p className="font-semibold">Check your inbox</p>
            <p className="mt-1 text-ink/75">
              If <strong>{state.sentTo}</strong> has a Collab Commons account, we sent it a link to choose a new
              password. The link expires in 1 hour.
            </p>
          </div>
        </div>
        {state.devResetLink ? (
          <div className="rounded-md border border-gold/40 bg-gold/10 px-3 py-2 text-xs leading-5 text-ink">
            <p className="font-semibold">Development mode: no email server is configured.</p>
            <p className="mt-1">The email wasn&apos;t sent. Use this link (it is also in the server log):</p>
            <a href={state.devResetLink} className="mt-1 block break-all font-semibold text-moss underline">
              {state.devResetLink}
            </a>
          </div>
        ) : null}
        <p className="text-sm text-ink/60">
          No email after a few minutes? Check spam. If you never confirmed your sign-up,{" "}
          <Link href="/login" className="font-semibold text-moss hover:underline">
            sign in
          </Link>{" "}
          and we&apos;ll send a new confirmation link instead.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <label className="block text-sm font-semibold text-ink">
        University email
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={state.email}
          placeholder="you@university.edu"
          className={inputClass}
        />
      </label>

      {state.error ? (
        <p role="alert" className="rounded-md border border-coral/30 bg-coral/10 px-3 py-2 text-sm text-coral">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="focus-ring inline-flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-moss disabled:opacity-60"
      >
        <KeyRound className="h-4 w-4" />
        {isPending ? "Please wait…" : "Send reset link"}
      </button>
    </form>
  );
}
