import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/session-user", () => ({ getSessionUserId: vi.fn() }));
vi.mock("@/lib/project-repository", () => ({ withdrawOwnApplication: vi.fn() }));
vi.mock("@/lib/notifications", () => ({
  notifyInBackground: vi.fn((_label, task) => task()),
  notifyOwnerOfWithdrawal: vi.fn(async () => {})
}));

import { POST } from "./route";
import { getSessionUserId } from "@/lib/session-user";
import { withdrawOwnApplication } from "@/lib/project-repository";
import { notifyOwnerOfWithdrawal } from "@/lib/notifications";

const request = () => new Request("http://localhost/api/applications/application-1/withdraw", { method: "POST" });
const context = { params: Promise.resolve({ id: "application-1" }) };

describe("POST /api/applications/[id]/withdraw", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when signed out", async () => {
    vi.mocked(getSessionUserId).mockResolvedValue(null);

    expect((await POST(request(), context)).status).toBe(401);
    expect(withdrawOwnApplication).not.toHaveBeenCalled();
  });

  it("returns 404 when it isn't the user's application or is already withdrawn", async () => {
    vi.mocked(getSessionUserId).mockResolvedValue("user-1");
    vi.mocked(withdrawOwnApplication).mockResolvedValue(false);

    expect((await POST(request(), context)).status).toBe(404);
    expect(notifyOwnerOfWithdrawal).not.toHaveBeenCalled();
  });

  it("withdraws the applicant's own application and tells the owner", async () => {
    vi.mocked(getSessionUserId).mockResolvedValue("user-1");
    vi.mocked(withdrawOwnApplication).mockResolvedValue(true);

    const response = await POST(request(), context);

    expect(response.status).toBe(200);
    expect((await response.json()).application.status).toBe("withdrawn");
    expect(withdrawOwnApplication).toHaveBeenCalledWith("application-1", "user-1");
    expect(notifyOwnerOfWithdrawal).toHaveBeenCalledWith("application-1");
  });
});
