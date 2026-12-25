const { cloudinary, isConfigured } = require("../config/cloudinary");
const { fail } = require("../utils/http");
exports.uploadImage = async (req, res) => {
  if (!isConfigured()) throw fail(503, "Image uploads are not configured. Add your Cloudinary credentials to .env.");
  if (!req.file) throw fail(400, "Choose an image file to upload");
  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder: "stayhub", resource_type: "image" }, (error, uploaded) => {
      if (error) reject(error); else resolve(uploaded);
    });
    stream.end(req.file.buffer);
  });
  res.status(201).json({ url: result.secure_url, publicId: result.public_id });
};
