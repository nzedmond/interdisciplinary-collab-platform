"use server";

import { revalidatePath } from "next/cache";
import { signOut } from "@/auth";
import { deleteAccount, setResearchConsent } from "@/lib/account";
import { getSessionUserId } from "@/lib/session-user";

export async function setResearchConsentAction(formData: FormData) {
  const userId = await getSessionUserId();
  if (!userId) {
    return;
  }

  await setResearchConsent(userId, formData.get("consent") === "yes");
  revalidatePath("/settings");
}

export type DeleteAccountState = { error?: string };

export async function deleteAccountAction(_state: DeleteAccountState, formData: FormData): Promise<DeleteAccountState> {
  const userId = await getSessionUserId();
  if (!userId) {
    return { error: "Your session ended. Sign in again to delete your account." };
  }

  if (String(formData.get("confirm") ?? "").trim().toLowerCase() !== "delete") {
    return { error: 'Type "delete" to confirm.' };
  }

  const result = await deleteAccount(userId, String(formData.get("password") ?? ""));

  if (result.status === "wrong-password") {
    return { error: "That password isn't right." };
  }

  if (result.status === "last-admin") {
    return { error: "You're the only admin. Make someone else an admin before deleting your account." };
  }

  // Deleted (or already gone): end the session.
  await signOut({ redirectTo: "/login?verified=account-deleted" });
  return {};
}
