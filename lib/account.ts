import { verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { RESEARCH_CONSENT_VERSION } from "@/lib/research-consent";

export async function getAccountSettings(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      role: true,
      researchConsentAt: true,
      _count: { select: { ownedProjects: true, applications: true } }
    }
  });

  if (!user) {
    return null;
  }

  return {
    email: user.email,
    isAdmin: user.role === "ADMIN",
    researchConsentAt: user.researchConsentAt,
    ownedProjects: user._count.ownedProjects,
    applications: user._count.applications
  };
}

export async function setResearchConsent(userId: string, consent: boolean) {
  await prisma.user.update({
    where: { id: userId },
    data: consent
      ? { researchConsentAt: new Date(), researchConsentVersion: RESEARCH_CONSENT_VERSION }
      : { researchConsentAt: null, researchConsentVersion: null }
  });
}

export type DeleteAccountResult =
  | { status: "deleted" }
  | { status: "wrong-password" }
  | { status: "last-admin" }
  | { status: "not-found" };

// Permanently deletes the account and everything that belongs to it: profile, skills,
// interests, saved projects, applications, and projects they own (with the
// applications to those projects). Requires the current password.
export async function deleteAccount(userId: string, password: string): Promise<DeleteAccountResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, role: true, passwordHash: true }
  });

  if (!user) {
    return { status: "not-found" };
  }

  if (!user.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
    return { status: "wrong-password" };
  }

  // Someone must be left who can run the site.
  if (user.role === "ADMIN") {
    const otherAdmins = await prisma.user.count({
      where: { role: "ADMIN", id: { not: userId }, suspendedAt: null }
    });
    if (otherAdmins === 0) {
      return { status: "last-admin" };
    }
  }

  await prisma.$transaction([
    // Unconfirmed sign-up links carry a password for this address.
    prisma.pendingSignup.deleteMany({ where: { email: user.email } }),
    // Everything else cascades from the user row (see schema.prisma).
    prisma.user.delete({ where: { id: userId } })
  ]);

  return { status: "deleted" };
}
