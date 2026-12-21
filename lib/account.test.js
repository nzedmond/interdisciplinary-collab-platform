import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: vi.fn(), count: vi.fn(async () => 0), delete: vi.fn(async () => ({})), update: vi.fn(async () => ({})) },
    pendingSignup: { deleteMany: vi.fn(async () => ({ count: 0 })) },
    $transaction: vi.fn(async (operations) => Promise.all(operations))
  }
}));

import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { RESEARCH_CONSENT_VERSION } from "@/lib/research-consent";
import { deleteAccount, setResearchConsent } from "./account";

let passwordHash;

beforeEach(async () => {
  vi.clearAllMocks();
  passwordHash ??= await hashPassword("right-password");
});

describe("deleteAccount", () => {
  it("refuses a wrong password and deletes nothing", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ email: "a@college.edu", role: "STUDENT", passwordHash });

    expect(await deleteAccount("u1", "wrong")).toEqual({ status: "wrong-password" });
    expect(prisma.user.delete).not.toHaveBeenCalled();
  });

  it("refuses to delete the last admin", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ email: "a@college.edu", role: "ADMIN", passwordHash });
    vi.mocked(prisma.user.count).mockResolvedValue(0);

    expect(await deleteAccount("u1", "right-password")).toEqual({ status: "last-admin" });
    expect(prisma.user.delete).not.toHaveBeenCalled();
  });

  it("deletes an admin when another admin remains", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ email: "a@college.edu", role: "ADMIN", passwordHash });
    vi.mocked(prisma.user.count).mockResolvedValue(1);

    expect(await deleteAccount("u1", "right-password")).toEqual({ status: "deleted" });
  });

  it("deletes the user (everything else cascades) and their pending sign-ups", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ email: "a@college.edu", role: "STUDENT", passwordHash });

    expect(await deleteAccount("u1", "right-password")).toEqual({ status: "deleted" });
    expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: "u1" } });
    expect(prisma.pendingSignup.deleteMany).toHaveBeenCalledWith({ where: { email: "a@college.edu" } });
  });
});

describe("setResearchConsent", () => {
  it("records the time and consent version when opting in, and clears both when opting out", async () => {
    await setResearchConsent("u1", true);
    const optIn = vi.mocked(prisma.user.update).mock.calls[0][0].data;
    expect(optIn.researchConsentAt).toBeInstanceOf(Date);
    expect(optIn.researchConsentVersion).toBe(RESEARCH_CONSENT_VERSION);

    await setResearchConsent("u1", false);
    expect(vi.mocked(prisma.user.update).mock.calls[1][0].data).toEqual({
      researchConsentAt: null,
      researchConsentVersion: null
    });
  });
});
