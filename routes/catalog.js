const express = require("express");
const mongoose = require("mongoose");
const auth = require("../middleware/auth");
const Task = require("../models/Task");
const { migrateLegacyTags } = require("../models/taskTags");

function catalogRouter(Model, kind) {
  const router = express.Router();
  const tags = kind === "tag";
  const limit = tags ? 24 : 60;
  router.use(auth);

  function values(body) {
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    return name && name.length <= limit ? { name, key: name.toLocaleLowerCase("ru") } : null;
  }

  function filter(req) {
    return mongoose.isObjectIdOrHexString(req.params.id)
      ? { _id: req.params.id, owner: req.user.id } : null;
  }

  function duplicate(error, res) {
    if (error.code !== 11000) throw error;
    return res.status(409).json({ error: "Запись с таким названием уже существует" });
  }

  function notify(req) {
    req.app.get("notifyTasksChanged")(req.user.id, tags ? "Метки обновлены" : "Проекты обновлены");
  }

  router.get("/", async (req, res) => {
    if (tags) await migrateLegacyTags(req.user.id);
    res.json(await Model.find({ owner: req.user.id }).sort({ key: 1 }));
  });

  router.post("/", async (req, res) => {
    const data = values(req.body);
    if (!data) return res.status(400).json({ error: `Введите название до ${limit} символов` });
    if (tags) await migrateLegacyTags(req.user.id);
    try {
      const item = await Model.create({ ...data, owner: req.user.id });
      notify(req);
      res.status(201).json(item);
    } catch (error) {
      return duplicate(error, res);
    }
  });

  router.patch("/:id", async (req, res) => {
    const query = filter(req);
    const data = values(req.body);
    if (!query || !data) return res.status(400).json({ error: "Проверьте данные для изменения" });
    if (tags) await migrateLegacyTags(req.user.id);
    try {
      const item = await Model.findOneAndUpdate(query, { $set: data }, { returnDocument: "after", runValidators: true });
      if (!item) return res.status(404).json({ error: "Запись не найдена" });
      notify(req);
      res.json(item);
    } catch (error) {
      return duplicate(error, res);
    }
  });

  router.delete("/:id", async (req, res) => {
    const query = filter(req);
    if (!query) return res.status(400).json({ error: "Некорректный ID" });
    if (tags) await migrateLegacyTags(req.user.id);
    const item = await Model.findOneAndDelete(query);
    if (!item) return res.status(404).json({ error: "Запись не найдена" });
    if (tags) await Task.updateMany({ owner: req.user.id, tagIds: item._id }, { $pull: { tagIds: item._id } });
    else await Task.updateMany({ owner: req.user.id, project: item._id }, { $set: { project: null } });
    notify(req);
    res.status(204).end();
  });
  return router;
}

module.exports = catalogRouter;
