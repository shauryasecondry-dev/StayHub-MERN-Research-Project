const router = require("express").Router();
const controller = require("../controllers/authController");
const { requireAuth } = require("../middleware/auth");
const { wrap } = require("../utils/http");
router.post("/register", wrap(controller.register));
router.post("/login", wrap(controller.login));
router.get("/me", requireAuth, wrap(controller.me));
module.exports = router;
