const express = require("express");
const router = express.Router();
const controller = require("./category.controller");
const allowTo = require("../../Middleware/allowTo");
const roleState = require("../../utils/roleState");
const verifyToken = require("../../Middleware/verifyToken");
const productRoute = require("../Products/product.route");
const validate = require("../../Middleware/validate");
const { categoryValidation, categoryUpdateValidation } = require("./category.validation");
router.use("/:cid/products", productRoute);
router
  .route("/deActive/:cid")
  .post(verifyToken, allowTo(roleState.Admin), controller.deActiveCategory);
router
  .route("/")
  .get(controller.getCategories)
  .post(
    verifyToken,
    allowTo(roleState.Admin),
    validate(categoryValidation),
    controller.postCategories,
  );

router
  .route("/:cid")
  .get(controller.getSingleCategory)
  .patch(
    verifyToken,
    allowTo(roleState.Admin),
    validate(categoryUpdateValidation),
    controller.patchCategory,
  )
  .delete(verifyToken, allowTo(roleState.Admin), controller.deleteCategory);
module.exports = router;
