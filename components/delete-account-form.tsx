"use client";

import { Trash2 } from "lucide-react";
import { useActionState } from "react";
import { deleteAccountAction, type DeleteAccountState } from "@/lib/account-actions";

const inputClass = "focus-ring mt-1 w-full rounded-md border border-ink/15 bg-white px-3 py-2 text-sm text-ink";
const labelClass = "block text-sm font-semibold text-ink";

export function DeleteAccountForm() {
  const [state, formAction, isPending] = useActionState<DeleteAccountState, FormData>(deleteAccountAction, {});

  return (
    <form action={formAction} className="mt-4 space-y-4">
      <label className={labelClass}>
        Your password
        <input name="password" type="password" required autoComplete="current-password" className={inputClass} />
      </label>
      <label className={labelClass}>
        Type <span className="font-mono">delete</span> to confirm
        <input name="confirm" required autoComplete="off" className={inputClass} />
      </label>

      {state.error ? (
        <p role="alert" className="rounded-md border border-coral/30 bg-coral/10 px-3 py-2 text-sm text-coral">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="focus-ring inline-flex items-center gap-2 rounded-md bg-coral px-4 py-2 text-sm font-semibold text-white transition hover:bg-coral/90 disabled:opacity-60"
      >
        <Trash2 className="h-4 w-4" />
        {isPending ? "Deleting…" : "Delete my account permanently"}
      </button>
    </form>
  );
}
