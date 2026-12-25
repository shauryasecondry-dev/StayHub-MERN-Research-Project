const router = require("express").Router();
const controller = require("../controllers/uploadController");
const { requireAuth } = require("../middleware/auth");
const upload = require("../middleware/upload");
const { wrap } = require("../utils/http");
router.post("/", requireAuth, upload.single("image"), wrap(controller.uploadImage));
module.exports = router;
