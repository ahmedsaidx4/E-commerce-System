const appError = require("./appError");

const parsePositiveInteger = (value, name, fallback, maximum) => {
  if (value === undefined || value === "") return fallback;
  if (!/^[1-9]\d*$/.test(String(value))) {
    throw new appError(`${name} must be a positive integer.`, 400, "VALIDATION_ERROR");
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed > maximum) {
    throw new appError(`${name} must be between 1 and ${maximum}.`, 400, "VALIDATION_ERROR");
  }
  return parsed;
};

const parsePagination = (query = {}, { defaultLimit = 12, maxLimit = 100 } = {}) => {
  const page = parsePositiveInteger(query.page, "page", 1, Number.MAX_SAFE_INTEGER);
  const limit = parsePositiveInteger(query.limit, "limit", defaultLimit, maxLimit);
  return { page, limit, skip: (page - 1) * limit };
};

const makePagination = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
  hasNextPage: page * limit < total,
  hasPreviousPage: page > 1,
});

const sendPaged = (res, key, items, page, limit, total, statusCode = 200) =>
  res.status(statusCode).json({
    status: "success",
    data: { [key]: items },
    pagination: makePagination(page, limit, total),
  });

module.exports = { parsePagination, makePagination, sendPaged };
