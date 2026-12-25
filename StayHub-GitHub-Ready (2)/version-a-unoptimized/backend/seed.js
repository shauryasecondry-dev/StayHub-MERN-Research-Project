require("dotenv").config();
const crypto = require("crypto");
const { Listing } = require("./models");
const connectDB = require("./config/db");
const { data } = require("./data");
function categoryFor(listing, index) {
  const text = `${listing.title} ${listing.description}`.toLowerCase();
  if (/beach|coast|ocean|sea|island|shore|surf/.test(text)) return "Beach";
  if (/farm|ranch|countryside|barn|vineyard|meadow/.test(text)) return "Farm";
  if (/lake|river|waterfront|waterfall|fishing|kayak/.test(text)) return "Lake";
  if (/snow|ski|arctic|alpine|mountain|chalet|glacier|winter/.test(text)) return "Arctic";
  return "Trending";
}
async function seed() {
  const copies = Number(process.env.SEED_COPIES || 10);
  if (!Number.isInteger(copies) || copies < 1 || copies > 100) throw new Error("SEED_COPIES must be an integer from 1 to 100");
  if (!process.env.MONGO_URL) throw new Error("Set MONGO_URL in .env");
  await connectDB();
  try {
    await Listing.deleteMany({});
    const docs = [];
    for (let copy = 0; copy < copies; copy++) data.forEach((source, index) => {
      const image = typeof source.image === "string" ? source.image : source.image.url;
      docs.push({ ...source, _id: (docs.length + 1).toString(16).padStart(24, "0"), synthetic: copy > 0,
        image: String(image).replace(/^http:\/\//i, "https://"), category: categoryFor(source, index),
        title: copy ? `${source.title} (synthetic copy ${copy + 1})` : source.title });
    });
    await Listing.insertMany(docs);
    const hash = crypto.createHash("sha256").update(JSON.stringify(docs)).digest("hex");
    console.log(JSON.stringify({ seeded: docs.length, sourceRecords: data.length, synthetic: docs.filter(d=>d.synthetic).length,
      categoryCounts: docs.reduce((a,d)=>(a[d.category]=(a[d.category]||0)+1,a),{}), uniqueImages: new Set(docs.map(d=>d.image)).size, sha256: hash }, null, 2));
    console.log("WARNING: seeding replaces the entire listings collection.");
  } finally { await require("mongoose").disconnect(); }
}
seed().catch(error => { console.error("Seeding failed:", error.message); process.exitCode = 1; });
