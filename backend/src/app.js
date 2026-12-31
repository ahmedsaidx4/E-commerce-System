const express = require("express");
const app = express();
const cors = require("cors");
const morgan = require("morgan");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const path = require("path");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./swagger");
//--------------Middlewares----------------------------------

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(express.json({ limit: "1mb" }));
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  }),
);
app.use(cookieParser());
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("tiny"));
}
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(
  "/uploads/avatars",
  express.static(path.join(__dirname, "uploads/avatars")),
);
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    message: {
      status: "fail",
      code: "RATE_LIMITED",
      message: "Too many requests. Please try again later.",
    },
    standardHeaders: true,
    legacyHeaders: false,
  }),
);

//----------------Routers-------------------------------------
app.get("/api/v1/health", (req, res) => {
  res.json({
    status: "success",
    message: "API is running",
  });
});
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get("/api-docs.json", (req, res) => res.json(swaggerSpec));
app.use("/api/v1/auth", require("./Modules/Auth/auth.route"));
app.use("/api/v1/users", require("./Modules/User/user.route"));
app.use("/api/v1/admins", require("./Modules/Admin/admin.route"));
app.use("/api/v1/categories", require("./Modules/Category/category.route"));
app.use("/api/v1/products", require("./Modules/Products/product.route"));
app.use("/api/v1/cart", require("./Modules/Cart/cart.route"));
app.use("/api/v1/orders", require("./Modules/Orders/order.route"));

//--------------Error Handles----------------------------------

app.use((req, res, next) => {
  return res.status(404).json({
    status: "fail",
    code: "NOT_FOUND",
    message: "URL not found.",
  });
});

app.use((error, req, res, next) => {
  let statusCode = error.statusCode || 500;
  let code = error.code;
  let message = error.message;

  if (error.type === "entity.parse.failed") {
    statusCode = 400;
    code = "INVALID_JSON";
    message = "Request body must contain valid JSON.";
  } else if (error.type === "entity.too.large") {
    statusCode = 413;
    code = "PAYLOAD_TOO_LARGE";
    message = "Request body is too large.";
  } else if (error.name === "CastError") {
    statusCode = 400;
    code = "INVALID_IDENTIFIER";
    message = "A supplied identifier is invalid.";
  } else if (error.code === 11000) {
    statusCode = 409;
    code = "DUPLICATE_RESOURCE";
    message = "A resource with these unique values already exists.";
  } else if (error.name === "ValidationError") {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    message = Object.values(error.errors).map((item) => item.message).join(" ");
  } else if (error.name === "MulterError") {
    statusCode = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    code = error.code;
    message = error.code === "LIMIT_FILE_SIZE" ? "Uploaded file is too large." : "Uploaded file is invalid.";
  } else if (statusCode >= 500) {
    code = "INTERNAL_SERVER_ERROR";
    message = "An unexpected error occurred.";
  }

  return res.status(statusCode).json({
    status: statusCode >= 500 ? "error" : "fail",
    code: code || "REQUEST_FAILED",
    message,
  });
});

module.exports = app;
