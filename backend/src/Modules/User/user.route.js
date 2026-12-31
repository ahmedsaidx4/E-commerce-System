const express = require("express");
const router = express.Router();
const controller = require("./user.controller");
const verifyToken = require("../../Middleware/verifyToken");
const validate = require("../../Middleware/validate");
const { editProfileSchema } = require("./user.validation");
const upload = require("../Auth/avatarUpload");
router
  .route("/me")
  .get(verifyToken, controller.profile)
  .patch(verifyToken, upload.single("image"), validate(editProfileSchema), controller.editProfile);
router.route("/de-active").post(verifyToken, controller.deActive);
module.exports = router;
