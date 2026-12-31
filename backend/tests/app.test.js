process.env.NODE_ENV = "test";
process.env.CLIENT_URL = "http://localhost:5173,http://localhost:4173";

const request = require("supertest");
const app = require("../src/app");

describe("HTTP application contract", () => {
  test("allows configured frontend origins with credentialed requests", async () => {
    const response = await request(app)
      .options("/api/v1/health")
      .set("Origin", "http://localhost:5173")
      .set("Access-Control-Request-Method", "GET");
    expect(response.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(response.headers["access-control-allow-credentials"]).toBe("true");
  });

  test("does not grant CORS access to an unconfigured origin", async () => {
    const response = await request(app)
      .options("/api/v1/health")
      .set("Origin", "https://untrusted.example")
      .set("Access-Control-Request-Method", "GET");
    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });

  test("uses a consistent JSON error shape for unknown routes", async () => {
    const response = await request(app).get("/not-a-route");
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      status: "fail",
      code: "NOT_FOUND",
      message: "URL not found.",
    });
  });

  test("returns the same error envelope for malformed JSON", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .set("Content-Type", "application/json")
      .send("{broken");
    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      status: "fail",
      code: "INVALID_JSON",
      message: "Request body must contain valid JSON.",
    });
  });
});
