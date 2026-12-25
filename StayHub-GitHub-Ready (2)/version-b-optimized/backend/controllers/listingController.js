const mongoose = require("mongoose");
const { Listing, categories } = require("../models");
const { fail } = require("../utils/http");
const validId = id => mongoose.isValidObjectId(id);
function cleanListing(body) {
  const allowed = ["title", "description", "location", "country", "category", "price", "image"];
  const payload = {};
  for (const key of allowed) if (Object.prototype.hasOwnProperty.call(body || {}, key)) payload[key] = body[key];
  if (payload.price !== undefined) payload.price = Number(payload.price);
  if (payload.image !== undefined) { try { const imageUrl = new URL(String(payload.image)); if (imageUrl.protocol !== "https:" || !imageUrl.hostname) throw new Error("invalid URL"); } catch { throw fail(400, "Image must be a valid HTTPS URL"); } }
  if (payload.category !== undefined && !categories.includes(payload.category)) throw fail(400, "Choose a valid property category");
  return payload;
}
exports.getListings = async (req, res) => {
  const { q = "", category = "", maxPrice = "", page = "1", limit = "12", sort = "recommended" } = req.query;
  const flags = req.app.locals.flags;
  const filter = {};
  if (flags.serverSearch) {
    if (q) {
      const escaped = String(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [{ location: new RegExp(escaped, "i") }, { title: new RegExp(escaped, "i") }, { country: new RegExp(escaped, "i") }];
    }
    if (category && categories.includes(String(category))) filter.category = String(category);
    if (Number(maxPrice) > 0) filter.price = { $lte: Number(maxPrice) };
  }
  const sortOptions = { "price-low": { price: 1, _id: 1 }, "price-high": { price: -1, _id: 1 }, newest: { createdAt: -1, _id: -1 }, recommended: { _id: 1 } };
  const query = Listing.find(filter).select({ "reviews.author": 0, "reviews.comment": 0, "reviews.createdAt": 0, "reviews.updatedAt": 0 }).sort(sortOptions[sort] || sortOptions.recommended);
  if (!flags.paginate || (!flags.serverSearch && req.query.all === "1")) {
    const items = await query.lean();
    return res.json({ items, total: items.length, page: 1, totalPages: 1 });
  }
  const size = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const total = await Listing.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(totalPages, Math.max(1, parseInt(page, 10) || 1));
  res.json({ items: await query.skip((current - 1) * size).limit(size).lean(), total, page: current, totalPages });
};
exports.getListing = async (req, res) => {
  if (!validId(req.params.id)) throw fail(400, "Invalid listing ID");
  const listing = await Listing.findById(req.params.id).lean();
  if (!listing) throw fail(404, "Listing not found");
  res.json(listing);
};
exports.createListing = async (req, res) => {
  const listing = await Listing.create({ ...cleanListing(req.body), owner: req.user.id });
  res.status(201).json(listing);
};
exports.updateListing = async (req, res) => {
  if (!validId(req.params.id)) throw fail(400, "Invalid listing ID");
  const listing = await Listing.findById(req.params.id);
  if (!listing) throw fail(404, "Listing not found");
  if (String(listing.owner) !== req.user.id && req.user.role !== "admin") throw fail(403, "You cannot edit this listing");
  const patch = cleanListing(req.body);
  if (!Object.keys(patch).length) throw fail(400, "No listing fields supplied");
  Object.assign(listing, patch);
  await listing.save();
  res.json(listing);
};
exports.deleteListing = async (req, res) => {
  if (!validId(req.params.id)) throw fail(400, "Invalid listing ID");
  const listing = await Listing.findById(req.params.id);
  if (!listing) throw fail(404, "Listing not found");
  if (String(listing.owner) !== req.user.id && req.user.role !== "admin") throw fail(403, "You cannot delete this listing");
  await listing.deleteOne();
  res.json({ ok: true });
};
exports.addReview = async (req, res) => {
  if (!validId(req.params.id)) throw fail(400, "Invalid listing ID");
  const listing = await Listing.findById(req.params.id);
  if (!listing) throw fail(404, "Listing not found");
  listing.reviews.push({ author: req.user.username, rating: Number(req.body.rating), comment: String(req.body.comment || "").trim() });
  await listing.save();
  res.status(201).json(listing);
};
exports.deleteReview = async (req, res) => {
  if (!validId(req.params.id)) throw fail(400, "Invalid listing ID");
  const listing = await Listing.findById(req.params.id);
  if (!listing) throw fail(404, "Listing not found");
  const review = listing.reviews.id(req.params.reviewId);
  if (!review) throw fail(404, "Review not found");
  if (review.author !== req.user.username && req.user.role !== "admin") throw fail(403, "You cannot delete this review");
  review.deleteOne(); await listing.save(); res.json(listing);
};
