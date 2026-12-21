"use client";

import { KeyRound } from "lucide-react";
import { useActionState } from "react";
import { resetPasswordAction, type ResetPasswordState } from "@/lib/auth-actions";

const inputClass = "focus-ring mt-1 w-full rounded-md border border-ink/15 bg-white px-3 py-2 text-sm text-ink";
const labelClass = "block text-sm font-semibold text-ink";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, isPending] = useActionState<ResetPasswordState, FormData>(resetPasswordAction, {});

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <input type="hidden" name="token" value={token} />
      <label className={labelClass}>
        New password
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className={inputClass} />
      </label>
      <label className={labelClass}>
        Confirm new password
        <input
          name="confirmPassword"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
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
        {isPending ? "Please wait…" : "Set new password"}
      </button>
    </form>
  );
}
