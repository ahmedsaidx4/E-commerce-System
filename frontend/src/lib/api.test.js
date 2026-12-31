import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, assetUrl, refreshSession, setAccessToken } from "./api";

const jsonResponse = (payload, status = 200) => new Response(JSON.stringify(payload), {
  status,
  headers: { "Content-Type": "application/json" },
});

describe("API client", () => {
  beforeEach(() => {
    setAccessToken(null);
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => vi.unstubAllGlobals());

  it("includes cookies on requests and attaches the current access token", async () => {
    setAccessToken("access-123");
    fetch.mockResolvedValueOnce(jsonResponse({ status: "success", data: { ok: true } }));
    await api.get("/users/me");
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("http://localhost:3000/api/v1/users/me");
    expect(options.credentials).toBe("include");
    expect(options.headers.get("Authorization")).toBe("Bearer access-123");
  });

  it("refreshes an expired access token and retries the original request", async () => {
    fetch
      .mockResolvedValueOnce(jsonResponse({ message: "expired" }, 401))
      .mockResolvedValueOnce(jsonResponse({ data: { token: "new-access" } }))
      .mockResolvedValueOnce(jsonResponse({ data: { user: { first_name: "Ahmed" } } }));
    const response = await api.get("/users/me");
    expect(response.data.user.first_name).toBe("Ahmed");
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(fetch.mock.calls[1][0]).toContain("/auth/refreshToken");
    expect(fetch.mock.calls[2][1].headers.get("Authorization")).toBe("Bearer new-access");
  });

  it("shares one refresh request across simultaneous session restores", async () => {
    fetch.mockResolvedValueOnce(jsonResponse({ data: { token: "restored" } }));
    const [first, second] = await Promise.all([refreshSession(), refreshSession()]);
    expect(first).toBe(second);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("returns the API's safe error message", async () => {
    fetch.mockResolvedValueOnce(jsonResponse({ message: "المخزون غير كافٍ" }, 409));
    await expect(api.post("/cart/items", { product: "p1", quantity: 2 }))
      .rejects.toMatchObject({ message: "المخزون غير كافٍ", status: 409 });
  });

  it("sends profile uploads as multipart data without overriding the boundary", async () => {
    fetch.mockResolvedValueOnce(jsonResponse({ status: "success" }));
    const body = new FormData();
    body.append("first_name", "Mona");
    body.append("image", new File(["image"], "avatar.png", { type: "image/png" }));

    await api.patch("/users/me", body);
    const [, options] = fetch.mock.calls[0];
    expect(options.body).toBe(body);
    expect(options.headers.has("Content-Type")).toBe(false);
  });

  it("resolves backend-hosted profile pictures and leaves remote URLs intact", () => {
    expect(assetUrl("/uploads/avatars/avatar.png")).toBe("http://localhost:3000/uploads/avatars/avatar.png");
    expect(assetUrl("https://cdn.example/avatar.png")).toBe("https://cdn.example/avatar.png");
  });
});
