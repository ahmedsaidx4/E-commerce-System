import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import EmailVerificationNotice from "./EmailVerificationNotice";
import { api } from "../lib/api";

const authState = vi.hoisted(() => ({ user: { email: "mona@example.com", emailVerificationStatus: false } }));
vi.mock("../features/auth/authContext", () => ({ useAuth: () => authState }));
vi.mock("../lib/api", () => ({ api: { post: vi.fn() } }));

afterEach(cleanup);

describe("EmailVerificationNotice", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.user = { email: "mona@example.com", emailVerificationStatus: false };
  });

  it("resends a verification email from the signed-in account", async () => {
    api.post.mockResolvedValue({ message: "Verification email sent." });
    render(<EmailVerificationNotice />);

    fireEvent.click(screen.getByRole("button", { name: "إعادة إرسال رابط التفعيل" }));

    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/auth/resend-verification", {}));
    expect(await screen.findByText("Verification email sent.")).toBeInTheDocument();
  });

  it("does not show when the user's email is already verified", () => {
    authState.user.emailVerificationStatus = true;
    const { container } = render(<EmailVerificationNotice />);
    expect(container).toBeEmptyDOMElement();
  });
});
