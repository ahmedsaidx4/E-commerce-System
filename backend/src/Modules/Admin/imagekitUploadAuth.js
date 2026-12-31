const crypto = require("node:crypto");
const asyncWrapper = require("../../Middleware/errorHandler");
const appError = require("../../utils/appError");

const createImageKitAuth = ({ publicKey, privateKey, now = Date.now(), token = crypto.randomUUID() }) => {
  if (!publicKey || !privateKey) {
    throw new appError("Image uploads are not configured yet.", 503, "FAIL", "IMAGE_UPLOAD_NOT_CONFIGURED");
  }
  const expire = Math.floor(now / 1000) + 5 * 60;
  const signature = crypto.createHmac("sha1", privateKey).update(`${token}${expire}`).digest("hex");
  return { token, expire, signature, publicKey };
};

const getImageKitUploadAuth = asyncWrapper(async (req, res) => {
  const data = createImageKitAuth({
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
  });
  return res.status(200).json({ status: "success", data });
});

module.exports = { createImageKitAuth, getImageKitUploadAuth };
