import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    passwordResetToken: {
      deleteMany: vi.fn(async () => ({ count: 0 })),
      count: vi.fn(async () => 0),
      create: vi.fn(async () => ({})),
      findUnique: vi.fn(),
      delete: vi.fn(async () => ({}))
    },
    pendingSignup: { deleteMany: vi.fn(async () => ({ count: 0 })) },
    user: {
      findUnique: vi.fn(),
      update: vi.fn(async () => ({}))
    },
    $transaction: vi.fn(async (operations) => Promise.all(operations))
  }
}));

vi.mock("@/lib/email", async (importOriginal) => ({
  ...(await importOriginal()),
  sendEmail: vi.fn(async () => ({ delivered: true })),
  isDevelopmentEmailFallback: vi.fn(() => false)
}));

import { prisma } from "@/lib/prisma";
import { isDevelopmentEmailFallback, sendEmail } from "@/lib/email";
import { hashToken } from "@/lib/email-verification";
import { verifyPassword } from "@/lib/password";
import { checkResetToken, requestPasswordReset, resetPassword } from "./password-reset";

const user = {
  id: "u1",
  name: "Ada Student",
  email: "ada@college.edu",
  passwordHash: "salt:hash",
  emailVerifiedAt: new Date(),
  suspendedAt: null
};

function tokenRecord(overrides = {}) {
  return {
    tokenHash: hashToken("t"),
    userId: "u1",
    expiresAt: new Date(Date.now() + 60_000),
    createdAt: new Date(),
    user: { id: "u1", email: user.email, suspendedAt: null },
    ...overrides
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(prisma.passwordResetToken.count).mockResolvedValue(0);
  vi.mocked(isDevelopmentEmailFallback).mockReturnValue(false);
});

describe("requestPasswordReset", () => {
  it("stores only a hash of the token and emails the raw token, valid for 1 hour", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(user);

    expect(await requestPasswordReset(user.email)).toEqual({ devLink: undefined });

    const stored = vi.mocked(prisma.passwordResetToken.create).mock.calls[0][0].data;
    const emailed = vi.mocked(sendEmail).mock.calls[0][0];
    const token = new URL(emailed.text.match(/https?:\/\/\S+/)[0]).searchParams.get("token");
    expect(emailed.to).toBe(user.email);
    expect(stored.tokenHash).toBe(hashToken(token));
    expect(stored.tokenHash).not.toBe(token);
    expect(stored.expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + 60 * 60 * 1000);
  });

  it.each([
    ["no account", null],
    ["an unconfirmed account", { ...user, emailVerifiedAt: null }],
    ["a passwordless account", { ...user, passwordHash: null }],
    ["a suspended account", { ...user, suspendedAt: new Date() }]
  ])("sends nothing for %s, and looks the same to the caller", async (_label, found) => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(found);

    expect(await requestPasswordReset("x@college.edu")).toEqual({});
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("sends nothing after 3 requests in the window", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(user);
    vi.mocked(prisma.passwordResetToken.count).mockResolvedValue(3);

    expect(await requestPasswordReset(user.email)).toEqual({});
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("removes the token when sending fails", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(user);
    vi.mocked(sendEmail).mockRejectedValueOnce(new Error("SMTP down"));

    await expect(requestPasswordReset(user.email)).rejects.toThrow("SMTP down");
    const { tokenHash } = vi.mocked(prisma.passwordResetToken.create).mock.calls[0][0].data;
    expect(prisma.passwordResetToken.delete).toHaveBeenCalledWith({ where: { tokenHash } });
  });

  it("returns the link for on-screen display only in the development fallback", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(user);
    vi.mocked(sendEmail).mockResolvedValueOnce({ delivered: false, loggedForDevelopment: true });
    vi.mocked(isDevelopmentEmailFallback).mockReturnValue(true);

    expect((await requestPasswordReset(user.email)).devLink).toMatch(/\/reset-password\?token=/);
  });
});

describe("checkResetToken", () => {
  it("reports valid, expired, invalid and suspended tokens", async () => {
    vi.mocked(prisma.passwordResetToken.findUnique).mockResolvedValueOnce(tokenRecord());
    expect(await checkResetToken("t")).toBe("valid");

    vi.mocked(prisma.passwordResetToken.findUnique).mockResolvedValueOnce(
      tokenRecord({ expiresAt: new Date(Date.now() - 1) })
    );
    expect(await checkResetToken("t")).toBe("expired");

    vi.mocked(prisma.passwordResetToken.findUnique).mockResolvedValueOnce(null);
    expect(await checkResetToken("t")).toBe("invalid");

    vi.mocked(prisma.passwordResetToken.findUnique).mockResolvedValueOnce(
      tokenRecord({ user: { id: "u1", email: user.email, suspendedAt: new Date() } })
    );
    expect(await checkResetToken("t")).toBe("invalid");

    expect(await checkResetToken("")).toBe("invalid");
  });
});

describe("resetPassword", () => {
  it("sets the new password, records the change, and spends every link", async () => {
    vi.mocked(prisma.passwordResetToken.findUnique).mockResolvedValue(tokenRecord());

    expect(await resetPassword("t", "new-password-123")).toEqual({ status: "reset" });

    const { where, data } = vi.mocked(prisma.user.update).mock.calls[0][0];
    expect(where).toEqual({ id: "u1" });
    expect(await verifyPassword("new-password-123", data.passwordHash)).toBe(true);
    expect(data.passwordChangedAt).toBeInstanceOf(Date);
    expect(prisma.passwordResetToken.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1" } });
    expect(prisma.pendingSignup.deleteMany).toHaveBeenCalledWith({ where: { email: user.email } });
  });

  it("refuses short passwords without touching the token", async () => {
    expect(await resetPassword("t", "short")).toEqual({ status: "weak-password" });
    expect(prisma.passwordResetToken.findUnique).not.toHaveBeenCalled();
  });

  it("refuses expired links and deletes them", async () => {
    vi.mocked(prisma.passwordResetToken.findUnique).mockResolvedValue(
      tokenRecord({ expiresAt: new Date(Date.now() - 1) })
    );

    expect(await resetPassword("t", "new-password-123")).toEqual({ status: "expired" });
    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(prisma.passwordResetToken.delete).toHaveBeenCalledWith({ where: { tokenHash: hashToken("t") } });
  });

  it("refuses unknown links", async () => {
    vi.mocked(prisma.passwordResetToken.findUnique).mockResolvedValue(null);

    expect(await resetPassword("t", "new-password-123")).toEqual({ status: "invalid" });
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});
