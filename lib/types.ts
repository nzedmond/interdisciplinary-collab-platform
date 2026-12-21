export type Role = "student" | "faculty" | "admin";

export type UserProfile = {
  id: string;
  name: string;
  role: Role;
  department?: string;
  majorOrTitle?: string;
  graduationYear?: number | null;
  skills: string[];
  interests: string[];
  portfolioUrl?: string | null;
  githubUrl?: string | null;
  email?: string;
  bio?: string | null;
  coursework?: string | null;
  experience?: string | null;
  resumeUrl?: string | null;
};

export type ProjectStatus = "open" | "reviewing" | "filled";

export type Project = {
  id: string;
  title: string;
  owner: string;
  ownerRole: "Faculty" | "Student" | "Staff";
  departments: string[];
  category: string;
  description: string;
  requiredSkills: string[];
  helpfulSkills: string[];
  commitment: string;
  duration: string;
  goals: string[];
  status: ProjectStatus;
  applicants: number;
  matchScore: number;
  recommendationReason: string;
  // Components of matchScore, kept for comparing semantic vs keyword matching.
  semanticScore?: number | null;
  keywordScore?: number;
  matchMethod?: "hybrid" | "keyword";
  verified?: boolean;
  archived?: boolean;
};

export type Application = {
  id: string;
  projectTitle: string;
  applicantName: string;
  status: "submitted" | "interview" | "accepted" | "declined" | "withdrawn";
  submittedAt: string;
};

export type OwnedProjectApplication = Application & {
  projectId: string;
  applicantId: string;
  applicantEmail: string;
  applicantDepartment?: string;
  applicantMajorOrTitle?: string;
  message?: string;
};
