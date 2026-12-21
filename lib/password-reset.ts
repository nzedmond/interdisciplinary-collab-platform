import { randomBytes } from "node:crypto";
import { appUrl, escapeHtml, isDevelopmentEmailFallback, sendEmail } from "@/lib/email";
import { hashToken } from "@/lib/email-verification";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

export const RESET_TTL_MS = 60 * 60 * 1000;
// At most this many reset emails per account per window (stops inbox flooding).
export const MAX_RESET_EMAILS_PER_WINDOW = 3;
export const RESET_EMAIL_WINDOW_MS = 15 * 60 * 1000;
export const MIN_PASSWORD_LENGTH = 8;

// The caller always tells the person "if an account exists, we sent a link", whatever
// happened here, so the form never reveals which addresses have accounts.
// devLink is set only in local development without an email server.
export type ResetRequestResult = { devLink?: string };

export async function requestPasswordReset(email: string): Promise<ResetRequestResult> {
  const now = Date.now();

  await prisma.passwordResetToken.deleteMany({ where: { expiresAt: { lt: new Date(now) } } });

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true, passwordHash: true, emailVerifiedAt: true, suspendedAt: true }
  });

  // Only accounts that can actually sign in get a link. Someone who never confirmed
  // their sign-up is sent a fresh confirmation link when they try to sign in instead.
  if (!user?.passwordHash || !user.emailVerifiedAt || user.suspendedAt) {
    return {};
  }

  const recent = await prisma.passwordResetToken.count({
    where: { userId: user.id, createdAt: { gt: new Date(now - RESET_EMAIL_WINDOW_MS) } }
  });
  if (recent >= MAX_RESET_EMAILS_PER_WINDOW) {
    return {};
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  await prisma.passwordResetToken.create({
    data: { tokenHash, userId: user.id, expiresAt: new Date(now + RESET_TTL_MS) }
  });

  const link = `${appUrl()}/reset-password?token=${token}`;
  const message = {
    to: user.email,
    subject: "Reset your Collab Commons password",
    text: [
      `Hi ${user.name},`,
      "",
      "Someone asked to reset the password for your Collab Commons account. To choose a new password, open:",
      link,
      "",
      "The link expires in 1 hour. If you didn't ask for this, ignore this email: your password won't change."
    ].join("\n"),
    html: `<p>Hi ${escapeHtml(user.name)},</p>
<p>Someone asked to reset the password for your Collab Commons account.</p>
<p><a href="${link}">Choose a new password</a></p>
<p>The link expires in 1 hour. If you didn't ask for this, ignore this email: your password won't change.</p>`
  };

  let result: Awaited<ReturnType<typeof sendEmail>>;
  try {
    result = await sendEmail(message);
  } catch (error) {
    // Nothing was sent: drop the token so it doesn't count against the limit.
    await prisma.passwordResetToken.delete({ where: { tokenHash } }).catch(() => {});
    throw error;
  }

  return { devLink: "loggedForDevelopment" in result && isDevelopmentEmailFallback() ? link : undefined };
}

export type ResetTokenStatus = "valid" | "expired" | "invalid";

async function findUsableToken(token: string) {
  if (!token) {
    return { status: "invalid" as const };
  }

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: { id: true, email: true, suspendedAt: true } } }
  });

  if (!record || record.user.suspendedAt) {
    return { status: "invalid" as const };
  }

  if (record.expiresAt.getTime() < Date.now()) {
    return { status: "expired" as const };
  }

  return { status: "valid" as const, record };
}

// For rendering the reset page: says whether to show the form. Doesn't use the token.
export async function checkResetToken(token: string): Promise<ResetTokenStatus> {
  return (await findUsableToken(token)).status;
}

export type ResetResult =
  | { status: "reset" }
  | { status: "expired" | "invalid" }
  | { status: "weak-password" };

export async function resetPassword(token: string, newPassword: string): Promise<ResetResult> {
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return { status: "weak-password" };
  }

  const found = await findUsableToken(token);
  if (found.status !== "valid") {
    if (found.status === "expired") {
      await prisma.passwordResetToken.delete({ where: { tokenHash: hashToken(token) } }).catch(() => {});
    }
    return { status: found.status };
  }

  const { user } = found.record;

  await prisma.$transaction([
    // passwordChangedAt ends sessions that started before now (see auth.ts).
    prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(newPassword), passwordChangedAt: new Date() }
    }),
    // Every outstanding reset link for this account is now spent.
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
    // So are stale sign-up links, which carry an old password.
    prisma.pendingSignup.deleteMany({ where: { email: user.email } })
  ]);

  return { status: "reset" };
}
