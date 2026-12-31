const appError = require("../utils/appError");

const validateEnv = (env = process.env) => {
  const required = ["MONGO_URL", "JWT_SECRET", "JWT_REFRESH_SECRET"];
  const missing = required.filter((key) => !env[key]);
  if (missing.length) {
    throw new appError(`Missing required environment variables: ${missing.join(", ")}.`, 500, "ERROR", "CONFIGURATION_ERROR");
  }
  if (env.JWT_SECRET === env.JWT_REFRESH_SECRET) {
    throw new appError("JWT_SECRET and JWT_REFRESH_SECRET must be different.", 500, "ERROR", "CONFIGURATION_ERROR");
  }
  const hasImageKitPublicKey = Boolean(env.IMAGEKIT_PUBLIC_KEY);
  const hasImageKitPrivateKey = Boolean(env.IMAGEKIT_PRIVATE_KEY);
  if (hasImageKitPublicKey !== hasImageKitPrivateKey) {
    throw new appError("IMAGEKIT_PUBLIC_KEY and IMAGEKIT_PRIVATE_KEY must be configured together.", 500, "ERROR", "CONFIGURATION_ERROR");
  }
  const port = Number(env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new appError("PORT must be an integer between 1 and 65535.", 500, "ERROR", "CONFIGURATION_ERROR");
  }
  if (env.COOKIE_SECURE !== undefined && !["true", "false"].includes(env.COOKIE_SECURE)) {
    throw new appError("COOKIE_SECURE must be true or false.", 500, "ERROR", "CONFIGURATION_ERROR");
  }
  const shippingRate = Number(env.SHIPPING_RATE ?? 0.1);
  const taxAmount = Number(env.TAX_AMOUNT ?? 20);
  if (!Number.isFinite(shippingRate) || shippingRate < 0 || shippingRate > 1) {
    throw new appError("SHIPPING_RATE must be between 0 and 1.", 500, "ERROR", "CONFIGURATION_ERROR");
  }
  if (!Number.isFinite(taxAmount) || taxAmount < 0) {
    throw new appError("TAX_AMOUNT must be a non-negative number.", 500, "ERROR", "CONFIGURATION_ERROR");
  }
  const sameSite = String(env.COOKIE_SAMESITE || (env.NODE_ENV === "production" ? "none" : "lax")).toLowerCase();
  if (!["strict", "lax", "none"].includes(sameSite)) {
    throw new appError("COOKIE_SAMESITE must be strict, lax, or none.", 500, "ERROR", "CONFIGURATION_ERROR");
  }
  const secure = env.COOKIE_SECURE === undefined ? env.NODE_ENV === "production" : env.COOKIE_SECURE === "true";
  if (sameSite === "none" && !secure) {
    throw new appError("COOKIE_SECURE must be true when COOKIE_SAMESITE is none.", 500, "ERROR", "CONFIGURATION_ERROR");
  }
  const currency = env.CURRENCY || "EGP";
  if (!/^[A-Za-z]{3}$/.test(currency)) {
    throw new appError("CURRENCY must be a three-letter code.", 500, "ERROR", "CONFIGURATION_ERROR");
  }
  if (env.CLIENT_URL) {
    const origins = env.CLIENT_URL.split(",").map((value) => value.trim()).filter(Boolean);
    for (const origin of origins) {
      let parsed;
      try { parsed = new URL(origin); } catch { throw new appError("CLIENT_URL must contain valid origins.", 500, "ERROR", "CONFIGURATION_ERROR"); }
      if (!["http:", "https:"].includes(parsed.protocol) || parsed.origin !== origin) {
        throw new appError("CLIENT_URL values must be origins without paths.", 500, "ERROR", "CONFIGURATION_ERROR");
      }
    }
  }
  return true;
};

module.exports = validateEnv;
