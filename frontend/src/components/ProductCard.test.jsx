import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ProductCard from "./ProductCard";

describe("ProductCard", () => {
  it("shows the product name and formatted price with a useful link", () => {
    render(<MemoryRouter><ProductCard product={{ _id: "p-1", name: "كوب فخار", price: 420, stock: 3 }} /></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "كوب فخار" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "عرض كوب فخار" })).toHaveAttribute("href", "/products/p-1");
    expect(screen.getByText(/٤٢٠/)).toBeInTheDocument();
    expect(screen.getByText("متاح")).toBeInTheDocument();
  });

  it("shows an image placeholder when a product has no photos", () => {
    render(<MemoryRouter><ProductCard product={{ _id: "p-2", name: "طبق", price: 150, stock: 0 }} /></MemoryRouter>);
    expect(screen.getByText("نفد")).toBeInTheDocument();
    expect(screen.getByLabelText("عرض طبق")).toBeInTheDocument();
  });
});
