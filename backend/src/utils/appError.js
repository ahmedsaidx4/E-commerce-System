class appError extends Error {
  constructor(message, statusCode = 400, statusText = "FAIL", code) {
    super(message);
    this.statusCode = statusCode;
    this.statusText = statusText;
    this.code = code || ({
      400: "BAD_REQUEST",
      401: "UNAUTHORIZED",
      403: "FORBIDDEN",
      404: "NOT_FOUND",
      409: "CONFLICT",
      422: "VALIDATION_ERROR",
    }[statusCode] || "REQUEST_FAILED");
  }
}

module.exports = appError;
