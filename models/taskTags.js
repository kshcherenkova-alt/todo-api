const Tag = require("./Tag");
const Task = require("./Task");

async function registerTags(owner, names) {
  const result = [];
  for (const name of names) {
    const key = name.toLocaleLowerCase("ru");
    const filter = { owner, key };
    let tag;
    try {
      tag = await Tag.findOneAndUpdate(filter, { $setOnInsert: { name } }, {
        upsert: true, returnDocument: "after",
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      tag = await Tag.findOne(filter);
    }
    if (tag) result.push(tag._id);
  }
  return [...new Map(result.map((id) => [String(id), id])).values()];
}

async function migrateLegacyTags(owner) {
  const pending = await Task.find({ owner, tagIds: { $exists: false }, "tags.0": { $exists: true } });
  for (const task of pending) {
    const tagIds = await registerTags(owner, task.tags);
    await Task.updateOne({ _id: task._id, owner, tagIds: { $exists: false } }, {
      $set: { tagIds, tags: [] },
    });
  }
}

async function renderTasks(owner, tasks) {
  const ids = [...new Set(tasks.flatMap((task) => (task.tagIds ?? []).map(String)))];
  const tags = ids.length ? await Tag.find({ owner, _id: { $in: ids } }).select("name") : [];
  const byId = new Map(tags.map((tag) => [String(tag._id), tag.name]));
  return tasks.map((task) => {
    const value = task.toJSON();
    if (task.tagIds) value.tags = task.tagIds.map((id) => byId.get(String(id))).filter(Boolean);
    delete value.tagIds;
    delete value.owner;
    return value;
  });
}

module.exports = { registerTags, migrateLegacyTags, renderTasks };
