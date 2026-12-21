import { describe, expect, it, vi } from "vitest";

const user = (id, email, researchConsentAt) => ({
  id,
  email,
  role: "STUDENT",
  department: "History",
  majorOrTitle: null,
  bio: null,
  experience: null,
  coursework: null,
  suspendedAt: null,
  researchConsentAt,
  skills: [],
  interests: []
});

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findMany: vi.fn(async () => [
        user("in", "in@college.edu", new Date()),
        user("out", "out@college.edu", null),
        user("demo", "demo@example.edu", null)
      ])
    },
    project: {
      findMany: vi.fn(async () => [
        {
          id: "p1",
          ownerId: "owner",
          title: "P",
          description: "D",
          category: "C",
          departments: ["Biology"],
          goals: [],
          status: "OPEN",
          skills: []
        }
      ])
    },
    application: {
      findMany: vi.fn(async () =>
        ["in", "out", "demo"].map((applicantId) => ({
          id: `a-${applicantId}`,
          applicantId,
          projectId: "p1",
          status: "SUBMITTED",
          createdAt: new Date("2026-12-01")
        }))
      )
    }
  }
}));

vi.mock("@/lib/match-service", () => ({
  scoreProjectsForProfile: vi.fn(async (_profile, projects) =>
    projects.map(() => ({ matchScore: 50, semanticScore: null, keywordScore: 50, matchMethod: "keyword" }))
  )
}));

import { getAnalytics } from "./analytics";

describe("getAnalytics research consent", () => {
  it("includes people who opted in and demo accounts, and leaves out everyone else", async () => {
    const analytics = await getAnalytics();

    expect(analytics.rows).toHaveLength(2);
    expect(analytics.rows.map((row) => row.synthetic).sort()).toEqual([false, true]);
    expect(analytics.participation.applications).toBe(2);
    expect(analytics.allAccounts).toBe(3);
    expect(analytics.consentedAccounts).toBe(1);
  });
});
