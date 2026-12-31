const dotenv = require("dotenv");
const path = require("path");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const validateEnv = require("../config/validateEnv");
const createInitialAdmin = require("../Modules/Admin/createInitialAdmin");

const run = async () => {
  dotenv.config({ path: path.join(__dirname, "..", "config", ".env") });
  validateEnv();
  await connectDB();
  try {
    const admin = await createInitialAdmin();
    console.log(`Initial administrator created: ${admin.email}`);
  } finally {
    await mongoose.disconnect();
  }
};

if (require.main === module) {
  run().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = run;
