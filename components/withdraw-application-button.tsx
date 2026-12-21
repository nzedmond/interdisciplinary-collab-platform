"use client";

import { Undo2 } from "lucide-react";
import { useState } from "react";

type WithdrawApplicationButtonProps = {
  applicationId: string;
  projectTitle: string;
  onWithdrawn: () => void;
};

// Two steps (Withdraw → Yes, withdraw) so a stray tap doesn't take back an application.
export function WithdrawApplicationButton({ applicationId, projectTitle, onWithdrawn }: WithdrawApplicationButtonProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function withdraw() {
    setIsPending(true);
    setError(null);

    try {
      const response = await fetch(`/api/applications/${applicationId}/withdraw`, { method: "POST" });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "The application could not be withdrawn.");
      }

      onWithdrawn();
    } catch (withdrawError) {
      setError(withdrawError instanceof Error ? withdrawError.message : "The application could not be withdrawn.");
    } finally {
      setIsPending(false);
      setIsConfirming(false);
    }
  }

  const buttonClass =
    "focus-ring inline-flex items-center gap-1 rounded-md border border-ink/15 bg-white px-2 py-1 text-xs font-semibold transition disabled:opacity-60";

  return (
    <div className="mt-2">
      {isConfirming ? (
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink/70">
          <span>Withdraw from {projectTitle}? The owner will be told.</span>
          <button
            type="button"
            disabled={isPending}
            onClick={withdraw}
            className={`${buttonClass} text-coral hover:border-coral`}
          >
            {isPending ? "Withdrawing…" : "Yes, withdraw"}
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => setIsConfirming(false)}
            className={`${buttonClass} text-ink/70 hover:border-ink`}
          >
            Keep it
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsConfirming(true)}
          className={`${buttonClass} text-ink/70 hover:border-coral hover:text-coral`}
        >
          <Undo2 className="h-3 w-3" />
          Withdraw
        </button>
      )}
      {error ? (
        <p role="alert" className="mt-1 text-xs text-coral">
          {error}
        </p>
      ) : null}
    </div>
  );
}
