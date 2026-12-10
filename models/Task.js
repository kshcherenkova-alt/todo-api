const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    description: String,
    completed: { type: Boolean, default: false },
    priority: { type: Number, default: 1, min: 1, max: 5 },
    dueDate: { type: String, default: null },
    repeat: { type: String, enum: ["none", "daily", "weekly", "monthly"], default: "none" },
    repeatDay: Number,
    nextOccurrenceOf: mongoose.Schema.Types.ObjectId,
    nextScheduled: { type: Boolean, default: false },
    projectId: Number,
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null },
    tags: [String],
    tagIds: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Tag" }], default: undefined },
    estimateMinutes: { type: Number, min: 1, max: 1440, default: null },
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
taskSchema.index({ owner: 1, createdAt: 1 });
taskSchema.index({ nextOccurrenceOf: 1 }, { unique: true, sparse: true });
module.exports = mongoose.model("Task", taskSchema);
