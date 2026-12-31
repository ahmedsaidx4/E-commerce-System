const dotenv = require("dotenv");
const path = require("path");
const mongoose = require("mongoose");
mongoose.set("autoIndex", false);
const connectDB = require("../config/db");
const validateEnv = require("../config/validateEnv");
const Cart = require("../Modules/Cart/cart.model");
const mergeCartItems = require("../Modules/Cart/mergeCartItems");

const run = async () => {
  dotenv.config({ path: path.join(__dirname, "..", "config", ".env") });
  validateEnv();
  await connectDB();
  try {
    const duplicateUsers = await Cart.aggregate([
      { $group: { _id: "$user", cartIds: { $push: "$_id" }, count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
    ]);
    for (const group of duplicateUsers) {
      const carts = await Cart.find({ _id: { $in: group.cartIds } })
        .sort({ updatedAt: -1 })
        .lean();
      const [keeper, ...duplicates] = carts;
      await Cart.collection.updateOne(
        { _id: keeper._id },
        { $set: { items: mergeCartItems(carts), updatedAt: new Date() } },
      );
      if (duplicates.length) {
        await Cart.deleteMany({ _id: { $in: duplicates.map((cart) => cart._id) } });
      }
    }
    await Cart.collection.createIndex({ user: 1 }, { unique: true });
    console.log(`Cart migration complete. Merged ${duplicateUsers.length} duplicate user carts.`);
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
