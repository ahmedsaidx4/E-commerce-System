const mongoose = require("mongoose");

const connectDB = () => {
  if (!process.env.MONGO_URL) {
    return Promise.reject(new Error("MONGO_URL is required."));
  }
  return mongoose.connect(process.env.MONGO_URL).then(() => {
    console.log("Database connected successfully.");
  });
};
module.exports = connectDB;
