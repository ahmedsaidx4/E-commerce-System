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
    };
    const next = (error) => (error ? reject(error) : resolve({ statusCode: res.statusCode }));
    try {
      handler(req, res, next);
    } catch (error) {
      reject(error);
    }
  });

module.exports = invoke;
