const crypto = require("node:crypto");
const { createImageKitAuth } = require("../src/Modules/Admin/imagekitUploadAuth");

describe("ImageKit upload authentication", () => {
  test("creates a short-lived signature using the private key", () => {
    const now = 1_800_000_000_000;
    const token = "upload-token";
    const auth = createImageKitAuth({ publicKey: "public_test", privateKey: "private_test", now, token });
    const expected = crypto.createHmac("sha1", "private_test").update(`${token}${auth.expire}`).digest("hex");

    expect(auth).toEqual({ token, expire: Math.floor(now / 1000) + 300, signature: expected, publicKey: "public_test" });
    expect(auth.expire).toBeLessThan(Math.floor(now / 1000) + 3600);
  });

  test("refuses to issue credentials when ImageKit is not configured", () => {
    expect(() => createImageKitAuth({ publicKey: "", privateKey: "" })).toThrow(expect.objectContaining({
      statusCode: 503,
      code: "IMAGE_UPLOAD_NOT_CONFIGURED",
    }));
  });
});
