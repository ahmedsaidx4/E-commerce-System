const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, "config", ".env") });
const validateEnv = require("./config/validateEnv");
const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    validateEnv();
    await connectDB();
    const server = app.listen(PORT, () => {
      console.log(
        `-------------------Server Is Ready on Port ${PORT}-------------------`,
      );
    });
    const shutdown = (signal) => {
      console.log(`${signal} received. Closing server.`);
      server.close(async () => {
        const mongoose = require("mongoose");
        await mongoose.disconnect();
        process.exit(0);
      });
    };
    process.once("SIGINT", () => shutdown("SIGINT"));
    process.once("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

startServer();
