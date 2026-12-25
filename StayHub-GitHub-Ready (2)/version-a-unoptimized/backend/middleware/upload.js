const multer = require("multer");
const storage = multer.memoryStorage();
function imageOnly(req, file, callback) {
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) {
    const error = new Error("Upload a JPG, PNG, WEBP or GIF image");
    error.status = 400;
    return callback(error);
  }
  callback(null, true);
}
module.exports = multer({ storage, fileFilter: imageOnly, limits: { fileSize: 5 * 1024 * 1024 } });
