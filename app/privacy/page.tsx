import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { researchConsentDetails } from "@/lib/research-consent";

export const metadata = { title: "Privacy notice · Collab Commons" };

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-8 scroll-mt-6">
      <h2 className="text-xl font-semibold text-ink">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-6 text-ink/75">{children}</div>
    </section>
  );
}

// Public (no sign-in needed), so people can read it before creating an account.
// Keep it in step with what the code actually does.
export default function PrivacyPage() {
  const contact = process.env.CONTACT_EMAIL;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <Link
        href="/"
        className="focus-ring inline-flex items-center gap-2 rounded-md border border-ink/15 bg-white px-3 py-2 text-sm font-semibold text-ink transition hover:border-moss hover:text-moss"
      >
        <ArrowLeft className="h-4 w-4" />
        Collab Commons
      </Link>

      <article className="mt-6 rounded-lg border border-ink/10 bg-white/90 p-6 shadow-soft sm:p-8">
        <h1 className="text-3xl font-bold tracking-normal text-ink">Privacy notice</h1>
        <p className="mt-3 text-sm leading-6 text-ink/70">
          Collab Commons helps students and faculty find interdisciplinary projects and collaborators. It&apos;s run as a
          student thesis project. This page explains, in plain terms, what it stores about you, who can see it, and what
          you can do about it.
        </p>

        <Section title="What we store">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Your account:</strong> name, university email, whether you&apos;re a student or faculty/staff, and a
              scrambled (hashed) form of your password. We never store the password itself.
            </li>
            <li>
              <strong>Your profile, if you fill it in:</strong> department, major or title, graduation year, bio,
              coursework, experience, skills, interests, and links (portfolio, GitHub, resume).
            </li>
            <li>
              <strong>What you do on the site:</strong> projects you post, projects you save, and applications you send
              (including your note and availability) and their status.
            </li>
          </ul>
        </Section>

        <Section title="Who can see it">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Projects</strong> you post are visible to everyone signed in, with your name and role as the owner.
            </li>
            <li>
              <strong>Your profile and email address</strong> are visible only to you, to site admins, and to the owners of
              projects you apply to.
            </li>
            <li>
              <strong>Your applications</strong> are visible to you, to the project&apos;s owner, and to site admins.
            </li>
            <li>
              <strong>Saved projects</strong> are visible only to you.
            </li>
            <li>
              <strong>Site admins</strong> can see all accounts, projects and applications so they can moderate the site
              (for example, suspending an account or verifying a project).
            </li>
          </ul>
        </Section>

        <Section title="How we use it">
          <p>
            To run the site: matching you with projects, showing your application to the project owner, and sending you
            emails about your account (confirming your address, resetting your password) and your applications (when
            someone applies to your project, or when an owner updates your application).
          </p>
          <p>
            Project matching uses an open-source language model that runs on Collab Commons&apos; own server. Your profile
            isn&apos;t sent to an outside AI service. We don&apos;t sell your information, show ads, or use tracking or
            advertising cookies. The only cookie keeps you signed in.
          </p>
          <p>
            The site is hosted by Vercel, its database by Neon, and emails are delivered by an email provider. They store
            and transmit data on our behalf.
          </p>
        </Section>

        <Section id="research" title="Research (optional)">
          <ul className="list-disc space-y-2 pl-5">
            {researchConsentDetails.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p>
            You choose when you sign up, and can change it any time in{" "}
            <Link href="/settings#research" className="font-semibold text-moss hover:underline">
              Settings
            </Link>
            .
          </p>
        </Section>

        <Section title="Your choices">
          <ul className="list-disc space-y-2 pl-5">
            <li>Edit or clear any part of your profile at any time.</li>
            <li>Withdraw an application from your dashboard. The project owner is told.</li>
            <li>Opt in or out of the research study in Settings.</li>
            <li>
              Delete your account in Settings. This permanently removes your account, profile, saved projects,
              applications, and any projects you posted (with their applications). Emails already sent, and anonymized
              research exports made before you deleted, can&apos;t be recalled.
            </li>
          </ul>
        </Section>

        <Section title="Questions">
          <p>
            {contact ? (
              <>
                Email{" "}
                <a href={`mailto:${contact}`} className="font-semibold text-moss hover:underline">
                  {contact}
                </a>{" "}
                with any question about your information or this notice.
              </>
            ) : (
              "Contact the site's administrator with any question about your information or this notice."
            )}
          </p>
        </Section>
      </article>
    </main>
  );
}
