import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/api";
import { notifyInBackground, notifyOwnerOfWithdrawal } from "@/lib/notifications";
import { withdrawOwnApplication } from "@/lib/project-repository";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getSessionUserId } from "@/lib/session-user";

type WithdrawRouteContext = {
  params: Promise<{
    id: string;
  }>;
};

// The applicant withdraws their own application. The owner is emailed.
export async function POST(request: Request, { params }: WithdrawRouteContext) {
  const rateLimitResult = enforceRateLimit(request, {
    bucket: "applications-withdraw",
    limit: 30,
    windowMs: 60_000
  });
  if (!rateLimitResult.allowed) {
    return errorResponse(429, `Too many requests. Try again in ${rateLimitResult.retryAfterSeconds} seconds.`);
  }

  const userId = await getSessionUserId();

  if (!userId) {
    return errorResponse(401, "Please sign in to withdraw an application.");
  }

  const { id } = await params;

  // Same answer for "not yours", "doesn't exist" and "already withdrawn", so ids can't be probed.
  if (!(await withdrawOwnApplication(id, userId))) {
    return errorResponse(404, "Application not found, or already withdrawn.");
  }

  notifyInBackground("application withdrawn", () => notifyOwnerOfWithdrawal(id));

  return NextResponse.json({ application: { id, status: "withdrawn" } });
}
