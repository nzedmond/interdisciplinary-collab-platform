import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, FlaskConical, ShieldAlert } from "lucide-react";
import { DeleteAccountForm } from "@/components/delete-account-form";
import { getAccountSettings } from "@/lib/account";
import { setResearchConsentAction } from "@/lib/account-actions";
import { researchConsentDetails } from "@/lib/research-consent";
import { getSessionUserId } from "@/lib/session-user";

export const dynamic = "force-dynamic";

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

export default async function SettingsPage() {
  const userId = await getSessionUserId();
  const settings = userId ? await getAccountSettings(userId) : null;

  if (!settings) {
    redirect("/login?callbackUrl=%2Fsettings");
  }

  const inStudy = settings.researchConsentAt !== null;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="focus-ring inline-flex items-center gap-2 rounded-md border border-ink/15 bg-white px-3 py-2 text-sm font-semibold text-ink transition hover:border-moss hover:text-moss"
      >
        <ArrowLeft className="h-4 w-4" />
        Dashboard
      </Link>

      <h1 className="mt-5 text-3xl font-bold tracking-normal text-ink">Account and privacy</h1>
      <p className="mt-2 text-sm text-ink/70">
        Signed in as <strong>{settings.email}</strong>. Read the{" "}
        <Link href="/privacy" className="font-semibold text-moss hover:underline">
          privacy notice
        </Link>{" "}
        for what Collab Commons stores and who can see it.
      </p>

      <section id="research" className="mt-6 rounded-lg border border-ink/10 bg-white p-5 shadow-soft">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
          <FlaskConical className="h-5 w-5 text-moss" />
          Research participation
        </h2>
        <p className="mt-2 text-sm font-semibold text-ink">
          {inStudy
            ? `You're taking part (since ${settings.researchConsentAt!.toISOString().slice(0, 10)}).`
            : "You're not taking part."}
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-ink/70">
          {researchConsentDetails.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <form action={setResearchConsentAction} className="mt-4">
          <input type="hidden" name="consent" value={inStudy ? "no" : "yes"} />
          <button
            type="submit"
            className={
              inStudy
                ? "focus-ring rounded-md border border-ink/15 bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:border-coral hover:text-coral"
                : "focus-ring rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-moss"
            }
          >
            {inStudy ? "Stop taking part" : "Take part in the study"}
          </button>
        </form>
      </section>

      <section className="mt-6 rounded-lg border border-coral/30 bg-white p-5 shadow-soft">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
          <ShieldAlert className="h-5 w-5 text-coral" />
          Delete your account
        </h2>
        <p className="mt-2 text-sm leading-6 text-ink/70">
          This permanently deletes your account, profile, saved projects and {plural(settings.applications, "application")}
          {settings.ownedProjects > 0 ? (
            <>
              , plus the <strong>{plural(settings.ownedProjects, "project")} you posted</strong> and every application to them
            </>
          ) : null}
          . It can&apos;t be undone. Anonymized research exports made before now aren&apos;t affected.
        </p>
        {settings.ownedProjects > 0 ? (
          <p className="mt-2 text-sm leading-6 text-ink/70">
            If other people still need a project you posted, tell its applicants before you delete your account: they won&apos;t
            be notified.
          </p>
        ) : null}
        <DeleteAccountForm />
      </section>
    </main>
  );
}
