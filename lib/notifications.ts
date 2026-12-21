import { after } from "next/server";
import { appUrl, escapeHtml, isSmtpConfigured, isSyntheticEmail, sendEmail, type OutgoingEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import type { Application } from "@/lib/types";

// Notification emails go out after the response is sent, so a slow or failing mail
// server never delays or breaks the action that triggered them. Failures are logged.
export function notifyInBackground(label: string, task: () => Promise<void>) {
  const run = () =>
    task().catch((error) => {
      console.error(`[notify] ${label} failed`, error);
    });

  try {
    // On Vercel this keeps the function alive until the email is sent.
    after(run);
  } catch {
    // Outside a request (scripts, tests): just start it.
    void run();
  }
}

type Recipient = { email: string; name: string; suspendedAt: Date | null };

// Suspended people get nothing. Seed/demo addresses (example.edu) would only bounce, so
// they're skipped when mail is really sent; in local development they go to the log.
function canEmail(recipient: Recipient) {
  return !recipient.suspendedAt && !(isSmtpConfigured() && isSyntheticEmail(recipient.email));
}

function footer(reason: string) {
  return {
    text: `\n\n—\nYou're getting this because ${reason} on Collab Commons.`,
    html: `<p style="color:#6b7280;font-size:12px">You're getting this because ${escapeHtml(reason)} on Collab Commons.</p>`
  };
}

function excerpt(text: string, max = 500) {
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

export function buildNewApplicationEmail(input: {
  owner: { email: string; name: string };
  applicant: { name: string; department: string | null; majorOrTitle: string | null };
  project: { title: string };
  message: string | null;
  resubmitted: boolean;
}): OutgoingEmail {
  const link = `${appUrl()}/projects/mine`;
  const who = [input.applicant.majorOrTitle, input.applicant.department].filter(Boolean).join(", ");
  const verb = input.resubmitted ? "updated their application to" : "applied to";
  const note = input.message ? excerpt(input.message) : null;
  const end = footer("you posted this project");

  return {
    to: input.owner.email,
    subject: `${input.applicant.name} ${verb} ${input.project.title}`,
    text: [
      `Hi ${input.owner.name},`,
      "",
      `${input.applicant.name}${who ? ` (${who})` : ""} ${verb} your project "${input.project.title}".`,
      ...(note ? ["", "Their note:", note] : []),
      "",
      `Review applicants: ${link}`
    ].join("\n") + end.text,
    html: `<p>Hi ${escapeHtml(input.owner.name)},</p>
<p><strong>${escapeHtml(input.applicant.name)}</strong>${who ? ` (${escapeHtml(who)})` : ""} ${verb} your project <strong>${escapeHtml(input.project.title)}</strong>.</p>
${note ? `<blockquote style="border-left:3px solid #d1d5db;margin:0;padding-left:12px;white-space:pre-line">${escapeHtml(note)}</blockquote>` : ""}
<p><a href="${link}">Review applicants</a></p>
${end.html}`
  };
}

// Statuses an owner can set that the applicant hears about.
type Decision = Exclude<Application["status"], "submitted" | "withdrawn">;

const decisionCopy: Record<Decision, { subject: string; body: string }> = {
  interview: {
    subject: "wants to talk about your application",
    body: "The project owner would like to talk with you about your application. Expect them to reach out by email, or contact them first."
  },
  accepted: {
    subject: "accepted your application",
    body: "Good news: your application was accepted. The project owner will be in touch about next steps."
  },
  declined: {
    subject: "update on your application",
    body: "The project owner decided not to move forward with your application this time. There are other open projects that may be a good fit."
  }
};

export function buildDecisionEmail(input: {
  applicant: { email: string; name: string };
  owner: { name: string; email: string };
  project: { id: string; title: string };
  status: Decision;
}): OutgoingEmail {
  const copy = decisionCopy[input.status];
  const projectLink = `${appUrl()}/projects/${input.project.id}`;
  const dashboardLink = `${appUrl()}/`;
  const subject =
    input.status === "declined"
      ? `${input.project.title}: ${copy.subject}`
      : `${input.owner.name} ${copy.subject} for ${input.project.title}`;
  const contact = input.status === "declined" ? null : `Contact: ${input.owner.name} <${input.owner.email}>`;
  const end = footer("you applied to this project");

  return {
    to: input.applicant.email,
    subject,
    text: [
      `Hi ${input.applicant.name},`,
      "",
      `About your application to "${input.project.title}":`,
      copy.body,
      ...(contact ? ["", contact] : []),
      "",
      `Project: ${projectLink}`,
      `Your applications: ${dashboardLink}`
    ].join("\n") + end.text,
    html: `<p>Hi ${escapeHtml(input.applicant.name)},</p>
<p>About your application to <strong>${escapeHtml(input.project.title)}</strong>:</p>
<p>${escapeHtml(copy.body)}</p>
${contact ? `<p>Contact: ${escapeHtml(input.owner.name)} &lt;<a href="mailto:${escapeHtml(input.owner.email)}">${escapeHtml(input.owner.email)}</a>&gt;</p>` : ""}
<p><a href="${projectLink}">View the project</a> · <a href="${dashboardLink}">Your applications</a></p>
${end.html}`
  };
}

const personSelect = {
  email: true,
  name: true,
  department: true,
  majorOrTitle: true,
  suspendedAt: true
} as const;

async function loadApplication(applicationId: string) {
  return prisma.application.findUnique({
    where: { id: applicationId },
    select: {
      message: true,
      createdAt: true,
      updatedAt: true,
      applicant: { select: personSelect },
      project: { select: { id: true, title: true, owner: { select: personSelect } } }
    }
  });
}

// Tells a project owner someone applied (or re-applied) to their project.
export async function notifyOwnerOfApplication(applicationId: string) {
  const application = await loadApplication(applicationId);
  if (!application || !canEmail(application.project.owner)) {
    return;
  }

  await sendEmail(
    buildNewApplicationEmail({
      owner: application.project.owner,
      applicant: application.applicant,
      project: application.project,
      message: application.message,
      // A re-submission updates the existing row, so it was created well before now.
      resubmitted: application.updatedAt.getTime() - application.createdAt.getTime() > 5_000
    })
  );
}

// Tells an applicant the owner moved their application to a new status.
export async function notifyApplicantOfDecision(applicationId: string, status: Application["status"]) {
  if (status === "submitted" || status === "withdrawn") {
    return;
  }

  const application = await loadApplication(applicationId);
  if (!application || !canEmail(application.applicant)) {
    return;
  }

  await sendEmail(
    buildDecisionEmail({
      applicant: application.applicant,
      owner: application.project.owner,
      project: application.project,
      status
    })
  );
}

export function buildWithdrawalEmail(input: {
  owner: { email: string; name: string };
  applicant: { name: string };
  project: { title: string };
}): OutgoingEmail {
  const link = `${appUrl()}/projects/mine`;
  const end = footer("you posted this project");

  return {
    to: input.owner.email,
    subject: `${input.applicant.name} withdrew their application to ${input.project.title}`,
    text: [
      `Hi ${input.owner.name},`,
      "",
      `${input.applicant.name} withdrew their application to your project "${input.project.title}". No action is needed.`,
      "",
      `Your projects: ${link}`
    ].join("\n") + end.text,
    html: `<p>Hi ${escapeHtml(input.owner.name)},</p>
<p><strong>${escapeHtml(input.applicant.name)}</strong> withdrew their application to your project <strong>${escapeHtml(input.project.title)}</strong>. No action is needed.</p>
<p><a href="${link}">Your projects</a></p>
${end.html}`
  };
}

// Tells a project owner an applicant withdrew.
export async function notifyOwnerOfWithdrawal(applicationId: string) {
  const application = await loadApplication(applicationId);
  if (!application || !canEmail(application.project.owner)) {
    return;
  }

  await sendEmail(
    buildWithdrawalEmail({
      owner: application.project.owner,
      applicant: application.applicant,
      project: application.project
    })
  );
}
