const { Schema, model } = require("mongoose");
const userSchema = new Schema({
  username: { type: String, required: true, trim: true, minlength: 3, maxlength: 30, unique: true, index: true },
  password: { type: String, required: true },
  role: { type: String, enum: ["user", "admin"], default: "user" }
}, { timestamps: true });
module.exports = model("User", userSchema);
