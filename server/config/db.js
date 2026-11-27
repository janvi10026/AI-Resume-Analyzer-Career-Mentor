const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      console.warn("⚠️ MONGODB_URI is not set. Continuing without MongoDB.");
      return;
    }

    // NOTE: the connection string is NOT printed on purpose,
    // because it contains your database password.
    console.log("Connecting to MongoDB...");

    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log("✅ MongoDB Connected Successfully");
  } catch (error) {
    // Resume analysis does not need MongoDB, so we do NOT crash the server.
    console.error("❌ MongoDB Connection Failed:", error.message);
    console.error(
      "⚠️ Server will keep running. Resume analysis still works without MongoDB."
    );
  }
};

module.exports = connectDB;