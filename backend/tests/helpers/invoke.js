const invoke = (handler, req = {}) =>
  new Promise((resolve, reject) => {
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        resolve({ statusCode: this.statusCode, body });
        return this;
      },
      cookie(name, value, options) {
        this.cookieValue = { name, value, options };
        return this;
      },
      clearCookie(name, options) {
        this.clearedCookie = { name, options };
        return this;
      },
    };
    const next = (error) => (error ? reject(error) : resolve({ statusCode: res.statusCode }));
    try {
      handler(req, res, next);
    } catch (error) {
      reject(error);
    }
  });

module.exports = invoke;
