const jwt = require("jsonwebtoken");
const { fail } = require("../utils/http");
function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    if (!header.startsWith("Bearer ")) throw new Error("Missing token");
    req.user = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    next();
  } catch { next(fail(401, "Please log in")); }
}
function requireAdmin(req, res, next) {
  if (req.user?.role === "admin") return next();
  next(fail(403, "Administrator access required"));
}
module.exports = { requireAuth, requireAdmin };
