const mongoose = require("mongoose");
const Task = require("../models/Task");

// Проверка формата id, иначе Mongoose бросит ошибку и будет 500
const checkId = (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ error: "Некорректный id" });
    return false;
  }
  return true;
};

const getTasks = async (req, res, next) => {
  try {
    const { search } = req.query;
    const filter = search ? { title: { $regex: search, $options: "i" } } : {};
    const tasks = await Task.find(filter).sort({ createdAt: 1 });
    res.status(200).json(tasks);
  } catch (e) {
    next(e);
  }
};

const getTaskById = async (req, res, next) => {
  try {
    if (!checkId(req, res)) return;
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: "Задача не найдена" });
    res.status(200).json(task);
  } catch (e) {
    next(e);
  }
};

const createTask = async (req, res, next) => {
  try {
    if (!req.body.title) {
      return res.status(400).json({ error: 'Поле "title" обязательно' });
    }
    const task = await Task.create(req.body);
    res.status(201).json(task);
  } catch (e) {
    next(e);
  }
};

const updateTask = async (req, res, next) => {
  try {
    if (!checkId(req, res)) return;
    if (!req.body.title) {
      return res.status(400).json({ error: 'Поле "title" обязательно' });
    }
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!task) return res.status(404).json({ error: "Задача не найдена" });
    res.status(200).json(task);
  } catch (e) {
    next(e);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    if (!checkId(req, res)) return;
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ error: "Задача не найдена" });
    res.status(200).json(task);
  } catch (e) {
    next(e);
  }
};

// ---- Работа с вложенным массивом subtasks ----

// Добавить подзадачу: $push
const addSubtask = async (req, res, next) => {
  try {
    if (!checkId(req, res)) return;
    if (!req.body.title) {
      return res.status(400).json({ error: 'Поле "title" обязательно' });
    }
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { $push: { subtasks: { title: req.body.title } } },
      { returnDocument: "after" },
    );
    if (!task) return res.status(404).json({ error: "Задача не найдена" });
    res.status(201).json(task);
  } catch (e) {
    next(e);
  }
};

// Изменить элемент внутри массива: позиционный оператор $
const updateSubtask = async (req, res, next) => {
  try {
    if (!checkId(req, res)) return;
    if (!mongoose.isValidObjectId(req.params.subId)) {
      return res.status(400).json({ error: "Некорректный id подзадачи" });
    }
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, "subtasks._id": req.params.subId },
      { $set: { "subtasks.$.done": req.body.done } },
      { returnDocument: "after" },
    );
    if (!task)
      return res.status(404).json({ error: "Задача или подзадача не найдена" });
    res.status(200).json(task);
  } catch (e) {
    next(e);
  }
};

// Удалить подзадачу: $pull
const deleteSubtask = async (req, res, next) => {
  try {
    if (!checkId(req, res)) return;
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { $pull: { subtasks: { _id: req.params.subId } } },
      { returnDocument: "after" },
    );
    if (!task) return res.status(404).json({ error: "Задача не найдена" });
    res.status(200).json(task);
  } catch (e) {
    next(e);
  }
};

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  addSubtask,
  updateSubtask,
  deleteSubtask,
};
