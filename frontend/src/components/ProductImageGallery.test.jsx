import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import ProductImageGallery from "./ProductImageGallery";

afterEach(cleanup);

describe("ProductImageGallery", () => {
  it("switches through all product photos using arrows and thumbnails", () => {
    render(<ProductImageGallery productName="حقيبة" images={["https://images.test/one.jpg", "https://images.test/two.jpg", "https://images.test/three.jpg"]} />);

    expect(screen.getByAltText("حقيبة، صورة 1 من 3")).toHaveAttribute("src", "https://images.test/one.jpg");
    fireEvent.click(screen.getByRole("button", { name: "الصورة التالية" }));
    expect(screen.getByAltText("حقيبة، صورة 2 من 3")).toHaveAttribute("src", "https://images.test/two.jpg");
    fireEvent.click(screen.getByRole("button", { name: "عرض الصورة 3" }));
    expect(screen.getByAltText("حقيبة، صورة 3 من 3")).toHaveAttribute("src", "https://images.test/three.jpg");
    fireEvent.click(screen.getByRole("button", { name: "الصورة التالية" }));
    expect(screen.getByAltText("حقيبة، صورة 1 من 3")).toBeInTheDocument();
  });

  it("shows the product placeholder without image URLs", () => {
    render(<ProductImageGallery productName="منتج" images={[]} />);
    expect(screen.getByText("تفاصيل تستاهل")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "الصورة التالية" })).not.toBeInTheDocument();
  });
});
