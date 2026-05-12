const mongoose = require("mongoose");

async function connectDB() {
  if (!process.env.MONGO_URI) {
    console.log("MONGO_URI not set. Using in-memory demo data.");
    return false;
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected.");
    return true;
  } catch (error) {
    console.warn("MongoDB connection failed. Using in-memory demo data.");
    console.warn(error.message);
    return false;
  }
}

function usingMongo() {
  return mongoose.connection.readyState === 1;
}

module.exports = {
  connectDB,
  usingMongo
};
