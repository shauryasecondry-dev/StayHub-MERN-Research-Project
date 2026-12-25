const mongoose = require("mongoose");
async function connectDB(uri = process.env.MONGO_URL) {
  if (!uri) throw new Error("MONGO_URL is missing. Add it to your .env file.");
  await mongoose.connect(uri);
  return mongoose.connection;
}
module.exports = connectDB;
