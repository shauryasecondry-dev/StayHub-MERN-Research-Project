const fail = (status, message) => Object.assign(new Error(message), { status });
const wrap = handler => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
module.exports = { fail, wrap };
