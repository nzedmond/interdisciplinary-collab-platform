import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: { application: { findUnique: vi.fn() } }
}));

vi.mock("@/lib/email", async (importOriginal) => ({
  ...(await importOriginal()),
  sendEmail: vi.fn(async () => ({ delivered: true })),
  isSmtpConfigured: vi.fn(() => true)
}));

import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import {
  buildDecisionEmail,
  buildNewApplicationEmail,
  notifyApplicantOfDecision,
  notifyOwnerOfApplication,
  notifyOwnerOfWithdrawal
} from "./notifications";

const owner = { email: "prof@college.edu", name: "Prof Owner", department: "History", majorOrTitle: "Professor", suspendedAt: null };
const applicant = { email: "stu@college.edu", name: "Stu Dent", department: "Computer Science", majorOrTitle: "CS major", suspendedAt: null };

function application(overrides = {}) {
  const createdAt = new Date();
  return {
    message: "I'd love to help.\n\nAvailability: 3-5 hrs/week",
    createdAt,
    updatedAt: createdAt,
    applicant,
    project: { id: "p1", title: "Oral Histories", owner },
    ...overrides
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("notifyOwnerOfApplication", () => {
  it("emails the owner with the applicant, their note, and a link to review", async () => {
    vi.mocked(prisma.application.findUnique).mockResolvedValue(application());

    await notifyOwnerOfApplication("a1");

    const email = vi.mocked(sendEmail).mock.calls[0][0];
    expect(email.to).toBe(owner.email);
    expect(email.subject).toBe("Stu Dent applied to Oral Histories");
    expect(email.text).toContain("I'd love to help.");
    expect(email.text).toContain("/projects/mine");
  });

  it("says 'updated' for a re-submission", async () => {
    vi.mocked(prisma.application.findUnique).mockResolvedValue(
      application({ createdAt: new Date(Date.now() - 86_400_000), updatedAt: new Date() })
    );

    await notifyOwnerOfApplication("a1");

    expect(vi.mocked(sendEmail).mock.calls[0][0].subject).toBe("Stu Dent updated their application to Oral Histories");
  });

  it("skips suspended owners, and demo addresses when mail is really sent", async () => {
    vi.mocked(prisma.application.findUnique).mockResolvedValueOnce(
      application({ project: { id: "p1", title: "T", owner: { ...owner, suspendedAt: new Date() } } })
    );
    await notifyOwnerOfApplication("a1");

    vi.mocked(prisma.application.findUnique).mockResolvedValueOnce(
      application({ project: { id: "p1", title: "T", owner: { ...owner, email: "demo@example.edu" } } })
    );
    await notifyOwnerOfApplication("a1");

    expect(sendEmail).not.toHaveBeenCalled();
  });
});

describe("notifyApplicantOfDecision", () => {
  it("emails the applicant with the owner's contact on acceptance", async () => {
    vi.mocked(prisma.application.findUnique).mockResolvedValue(application());

    await notifyApplicantOfDecision("a1", "accepted");

    const email = vi.mocked(sendEmail).mock.calls[0][0];
    expect(email.to).toBe(applicant.email);
    expect(email.subject).toBe("Prof Owner accepted your application for Oral Histories");
    expect(email.text).toContain(owner.email);
    expect(email.text).toContain("/projects/p1");
  });

  it("leaves the owner's address out of a decline", () => {
    const email = buildDecisionEmail({ applicant, owner, project: { id: "p1", title: "T" }, status: "declined" });

    expect(email.text).not.toContain(owner.email);
  });

  it("sends nothing for 'submitted' or to suspended applicants", async () => {
    await notifyApplicantOfDecision("a1", "submitted");
    vi.mocked(prisma.application.findUnique).mockResolvedValue(
      application({ applicant: { ...applicant, suspendedAt: new Date() } })
    );
    await notifyApplicantOfDecision("a1", "interview");

    expect(sendEmail).not.toHaveBeenCalled();
  });
});

describe("email bodies", () => {
  it("escapes user-written text in HTML", () => {
    const email = buildNewApplicationEmail({
      owner,
      applicant: { ...applicant, name: "<b>x</b>" },
      project: { title: "<script>alert(1)</script>" },
      message: "<img src=x onerror=alert(1)>",
      resubmitted: false
    });

    expect(email.html).not.toContain("<script>");
    expect(email.html).not.toContain("<img");
    expect(email.html).not.toContain("<b>x</b>");
  });
});

describe("notifyOwnerOfWithdrawal", () => {
  it("tells the owner who withdrew from which project", async () => {
    vi.mocked(prisma.application.findUnique).mockResolvedValue(application());

    await notifyOwnerOfWithdrawal("a1");

    const email = vi.mocked(sendEmail).mock.calls[0][0];
    expect(email.to).toBe(owner.email);
    expect(email.subject).toBe("Stu Dent withdrew their application to Oral Histories");
  });

  it("never sends a decision email for 'withdrawn'", async () => {
    await notifyApplicantOfDecision("a1", "withdrawn");
    expect(sendEmail).not.toHaveBeenCalled();
  });
});
