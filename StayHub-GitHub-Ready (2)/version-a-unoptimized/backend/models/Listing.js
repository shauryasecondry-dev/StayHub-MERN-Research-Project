const { Schema, model } = require("mongoose");
const categories = ["Beach", "Farm", "Lake", "Arctic", "Trending"];
const reviewSchema = new Schema({
  author: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true, trim: true, maxlength: 1000 }
}, { timestamps: true });
const listingSchema = new Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
  location: { type: String, required: true, trim: true, maxlength: 120, index: true },
  country: { type: String, required: true, trim: true, maxlength: 80 },
  category: { type: String, required: true, enum: categories, index: true },
  synthetic: { type: Boolean, default: false },
  price: { type: Number, required: true, min: 1, max: 10000000 },
  image: { type: String, required: true, validate: { validator: value => { try { const url = new URL(value); return url.protocol === "https:" && Boolean(url.hostname); } catch { return false; } }, message: "Image must be a valid HTTPS URL" } },
  owner: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
  reviews: [reviewSchema]
}, { timestamps: true });
listingSchema.index({ location: "text", title: "text", description: "text" });
const Listing = model("Listing", listingSchema);
module.exports = { Listing, categories };
