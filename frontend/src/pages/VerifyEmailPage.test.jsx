import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import VerifyEmailPage from "./VerifyEmailPage";
import { api } from "../lib/api";

const authState = vi.hoisted(() => ({ refreshUser: vi.fn() }));
vi.mock("../features/auth/authContext", () => ({ useAuth: () => authState }));
vi.mock("../lib/api", () => ({ api: { get: vi.fn() } }));

afterEach(cleanup);

describe("VerifyEmailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.refreshUser.mockResolvedValue({ emailVerificationStatus: true });
  });

  it("confirms the email through the API and refreshes the active account", async () => {
    api.get.mockResolvedValue({ message: "Email Verification Successful" });
    render(<MemoryRouter initialEntries={["/verify-email/u7/token123"]}><Routes><Route path="/verify-email/:userId/:token" element={<VerifyEmailPage />} /></Routes></MemoryRouter>);

    await waitFor(() => expect(screen.getByText("Email Verification Successful")).toBeInTheDocument());
    expect(api.get).toHaveBeenCalledWith("/auth/verify-email/u7/token123");
    expect(authState.refreshUser).toHaveBeenCalledTimes(1);
  });

  it("shows an expired or invalid link message", async () => {
    api.get.mockRejectedValue(new Error("Token expired or invalid signature"));
    render(<MemoryRouter initialEntries={["/verify-email/u7/expired"]}><Routes><Route path="/verify-email/:userId/:token" element={<VerifyEmailPage />} /></Routes></MemoryRouter>);

    expect(await screen.findByText("Token expired or invalid signature")).toBeInTheDocument();
    expect(authState.refreshUser).not.toHaveBeenCalled();
  });
});
