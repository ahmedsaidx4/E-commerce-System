const fs = require("node:fs");
const appError = require("../utils/appError");

const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      convert: true,
    });

    if (error) {
      if (req.file?.path) {
        fs.unlink(req.file.path, () => {});
      }

      return next(
        new appError(
          error.details.map((detail) => detail.message).join(" "),
          400,
          "FAIL",
          "VALIDATION_ERROR",
        ),
      );
    }
    req.body = value;

    next();
  };
};
module.exports = validate;
