const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true, maxlength: 60 },
  key: { type: String, required: true },
}, { timestamps: true, toJSON: { virtuals: true } });
schema.index({ owner: 1, key: 1 }, { unique: true });

module.exports = mongoose.model("Project", schema);
