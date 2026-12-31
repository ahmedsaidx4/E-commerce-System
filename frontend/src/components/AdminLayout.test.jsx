import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AdminLayout from "./AdminLayout";

const authState = vi.hoisted(() => ({ current: { user: null, ready: true } }));
vi.mock("../features/auth/authContext", () => ({ useAuth: () => authState.current }));
vi.mock("../pages/AdminPage", () => ({ default: () => <div>محتوى الإدارة</div> }));

afterEach(cleanup);

describe("AdminLayout", () => {
  it("redirects a regular user away from the private admin page", () => {
    authState.current = { user: { role: "Customer" }, ready: true };
    render(<MemoryRouter initialEntries={["/admin"]}><Routes><Route path="/admin" element={<AdminLayout />} /><Route path="/account" element={<p>حساب العميل</p>} /></Routes></MemoryRouter>);
    expect(screen.getByText("حساب العميل")).toBeInTheDocument();
    expect(screen.queryByText("محتوى الإدارة")).not.toBeInTheDocument();
  });

  it("shows a separate admin shell to an administrator", () => {
    authState.current = { user: { role: "Admin", first_name: "أحمد" }, ready: true };
    render(<MemoryRouter initialEntries={["/admin"]}><Routes><Route path="/admin" element={<AdminLayout />} /></Routes></MemoryRouter>);
    expect(screen.getByText("لوحة إدارة E-Shop")).toBeInTheDocument();
    expect(screen.getByText("محتوى الإدارة")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /العودة للمتجر/ })).toHaveAttribute("href", "/");
  });
});
