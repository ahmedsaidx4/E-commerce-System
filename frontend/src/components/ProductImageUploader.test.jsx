import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ProductImageUploader from "./ProductImageUploader";
import { api } from "../lib/api";
import { upload } from "@imagekit/javascript";

vi.mock("../lib/api", () => ({ api: { get: vi.fn() } }));
vi.mock("@imagekit/javascript", () => ({ upload: vi.fn() }));

describe("ProductImageUploader", () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({ data: { token: "token", expire: 123, signature: "sig", publicKey: "public" } });
    upload.mockResolvedValue({ url: "https://ik.imagekit.io/demo/item.webp" });
  });

  it("requests a temporary signature and returns the uploaded URL", async () => {
    const onChange = vi.fn();
    const { container } = render(<ProductImageUploader images={[]} onChange={onChange} />);
    const file = new File([new Uint8Array([1, 2, 3])], "item.webp", { type: "image/webp" });

    fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [file] } });

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(["https://ik.imagekit.io/demo/item.webp"]));
    expect(api.get).toHaveBeenCalledWith("/admins/images/upload-auth");
    expect(upload).toHaveBeenCalledWith(expect.objectContaining({ publicKey: "public", file, folder: "/e-shop/products" }));
  });

  it("rejects unsupported files before contacting ImageKit", async () => {
    const { container } = render(<ProductImageUploader images={[]} onChange={vi.fn()} />);
    const file = new File(["not an image"], "notes.txt", { type: "text/plain" });

    fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [file] } });

    expect(await screen.findByRole("status")).toHaveTextContent("ارفع صور JPG أو PNG أو WEBP");
    expect(api.get).not.toHaveBeenCalled();
    expect(upload).not.toHaveBeenCalled();
  });
});
