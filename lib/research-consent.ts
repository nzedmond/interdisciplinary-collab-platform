// The research opt-in, in one place so the wording can be replaced with the
// IRB-approved text. Change RESEARCH_CONSENT_VERSION whenever the meaning changes:
// each person's record keeps the version they agreed to.
export const RESEARCH_CONSENT_VERSION = "2026-12-draft";

export const researchConsentSummary =
  "Include my activity in the Collab Commons research study (optional, and you can change this any time in Settings).";

export const researchConsentDetails = [
  "Collab Commons is part of a research project on how students and faculty find interdisciplinary collaborators, and how well different matching methods work.",
  "If you opt in, your activity on the site (your profile's department, role, skills and interests; the projects you apply to; and what happens to those applications) can be analyzed for that research.",
  "Research data is exported without names, email addresses or the text of your messages. Each person and application is replaced by a code that can't be turned back into who you are.",
  "Taking part is voluntary. Saying no doesn't change anything about how the site works for you, and you can opt out later in Settings. Analysis already done with anonymized data can't be undone.",
  "Results may be published in a thesis or academic papers, only as anonymized or aggregate findings."
];

// Who analytics may include: people who opted in, plus demo accounts, which are
// synthetic and flagged as such in every report.
export function isInStudy(user: { researchConsentAt: Date | null; email: string }, isSynthetic: (email: string) => boolean) {
  return user.researchConsentAt !== null || isSynthetic(user.email);
}
