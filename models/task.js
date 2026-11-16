const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: String,
    completed: { type: Boolean, default: false },
    priority: { type: Number, default: 1 },
    projectId: Number,
    tags: [String],
    subtasks: [
      {
        title: { type: String, required: true },
        done: { type: Boolean, default: false },
      },
    ],
  },
  { timestamps: true },
);
taskSchema.set("toJSON", { virtuals: true });
module.exports = mongoose.model("Task", taskSchema);
