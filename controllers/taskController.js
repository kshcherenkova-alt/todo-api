const mongoose = require("mongoose");
const Task = require("../models/Task");
const Project = require("../models/Project");
const { registerTags, renderTasks } = require("../models/taskTags");
const { repeats, isDate, nextDueDate } = require("../models/taskSchedule");

function badRequest(message) {
  return Object.assign(new Error(message), { name: "TaskInputError" });
}

function selectTask(req) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) throw badRequest("Некорректный ID задачи");
  return { _id: req.params.id, owner: req.user.id };
}

function selectSubtask(req) {
  if (!mongoose.isObjectIdOrHexString(req.params.subId)) throw badRequest("Некорректный ID пункта");
  return { ...selectTask(req), "subtasks._id": req.params.subId };
}

function cleanTitle(value) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > 120) {
    throw badRequest("Введите название длиной от 1 до 120 символов");
  }
  return value.trim();
}

function taskChanges(body, previous, create = false) {
  const changes = {};
  if (create || Object.hasOwn(body, "title")) changes.title = cleanTitle(body.title);
  if (Object.hasOwn(body, "description")) {
    if (typeof body.description !== "string" || body.description.length > 2000) {
      throw badRequest("Описание должно содержать не более 2000 символов");
    }
    changes.description = body.description.trim();
  }
  if (Object.hasOwn(body, "priority")) {
    if (!Number.isInteger(body.priority) || body.priority < 1 || body.priority > 5) {
      throw badRequest("Выберите приоритет от 1 до 5");
    }
    changes.priority = body.priority;
  }
  if (Object.hasOwn(body, "estimateMinutes")) {
    const minutes = body.estimateMinutes;
    if (minutes !== null && (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440)) {
      throw badRequest("Оценка времени должна быть целым числом от 1 до 1440 минут");
    }
    changes.estimateMinutes = minutes;
  }
  if (Object.hasOwn(body, "tags")) {
    if (!Array.isArray(body.tags) || body.tags.length > 8 ||
        body.tags.some((tag) => typeof tag !== "string" || !tag.trim() || tag.trim().length > 24)) {
      throw badRequest("Добавь до 8 меток. Каждая может содержать до 24 символов");
    }
    const unique = new Map();
    for (const tag of body.tags.map((label) => label.trim())) {
      const key = tag.toLocaleLowerCase("ru");
      if (!unique.has(key)) unique.set(key, tag);
    }
    changes.tags = [...unique.values()];
  }
  if (Object.hasOwn(body, "completed")) {
    if (typeof body.completed !== "boolean") throw badRequest("Некорректный статус задачи");
    changes.completed = body.completed;
  }
  if (Object.hasOwn(body, "dueDate")) {
    if (body.dueDate !== null && !isDate(body.dueDate)) throw badRequest("Введите корректную дату");
    changes.dueDate = body.dueDate;
  }
  if (Object.hasOwn(body, "repeat")) {
    if (!repeats.has(body.repeat)) throw badRequest("Выберите корректный период повторения");
    changes.repeat = body.repeat;
  }
  const dueDate = Object.hasOwn(changes, "dueDate") ? changes.dueDate : previous?.dueDate;
  const repeat = changes.repeat ?? previous?.repeat ?? "none";
  if (repeat !== "none" && !dueDate) throw badRequest("Для повторяющейся задачи нужен срок");
  if (repeat === "monthly" && (dueDate !== previous?.dueDate || previous?.repeat !== "monthly")) {
    changes.repeatDay = Number(dueDate.slice(8));
  }
  return changes;
}

function notify(req, message) {
  req.app.get("notifyTasksChanged")(req.user.id, message);
}

async function prepareRelations(owner, body, data) {
  if (Object.hasOwn(body, "project")) {
    const project = body.project;
    if (project !== null && (!mongoose.isObjectIdOrHexString(project) ||
        !await Project.exists({ _id: project, owner }))) {
      throw badRequest("Выбери проект из своего списка");
    }
    data.project = project;
  }
  if (Object.hasOwn(data, "tags")) {
    data.tagIds = await registerTags(owner, data.tags);
    data.tags = [];
  }
}

async function sendTask(req, res, task, status = 200) {
  const [value] = await renderTasks(req.user.id, [task]);
  return res.status(status).json(value);
}

function notFound(res) {
  return res.status(404).json({ error: "Задача или пункт не найдены" });
}

async function scheduleNext(task) {
  if (!task.completed || task.repeat === "none" || !task.dueDate || task.nextScheduled) return false;
  const dueDate = nextDueDate(task.dueDate, task.repeat, task.repeatDay);
  if (!isDate(dueDate)) return false;
  const next = {
    owner: task.owner,
    title: task.title,
    description: task.description,
    priority: task.priority,
    tags: task.tags,
    tagIds: task.tagIds,
    estimateMinutes: task.estimateMinutes,
    projectId: task.projectId,
    project: task.project,
    repeat: task.repeat,
    repeatDay: task.repeatDay,
    nextOccurrenceOf: task._id,
    dueDate,
    completed: false,
    subtasks: task.subtasks.map(({ title }) => ({ title, done: false })),
  };
  let inserted = false;
  try {
    const result = await Task.updateOne(
      { nextOccurrenceOf: task._id }, { $setOnInsert: next }, { upsert: true, runValidators: true },
    );
    inserted = result.upsertedCount === 1;
  } catch (error) {
    if (error.code !== 11000 || !error.keyPattern?.nextOccurrenceOf) throw error;
  }
  await Task.updateOne({ _id: task._id, owner: task.owner }, { $set: { nextScheduled: true } });
  return inserted;
}

async function getTasks(req, res) {
  const filter = { owner: req.user.id };
  const pending = await Task.find({
    ...filter, completed: true, repeat: { $in: ["daily", "weekly", "monthly"] },
    dueDate: { $ne: null }, nextScheduled: { $ne: true },
  });
  const recovered = await Promise.all(pending.map(scheduleNext));
  if (recovered.includes(true)) notify(req, "Следующее повторение добавлено");
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    const term = req.query.search.trim().slice(0, 120);
    filter.title = { $regex: RegExp.escape(term), $options: "i" };
  }
  const tasks = await Task.find(filter).sort({ createdAt: 1 });
  res.json(await renderTasks(req.user.id, tasks));
}

async function getTaskById(req, res) {
  const task = await Task.findOne(selectTask(req));
  return task ? sendTask(req, res, task) : notFound(res);
}

async function createTask(req, res) {
  const body = req.body ?? {};
  const data = taskChanges(body, null, true);
  await prepareRelations(req.user.id, body, data);
  const task = await Task.create({ ...data, owner: req.user.id });
  if (task.completed) await scheduleNext(task);
  notify(req, "Задача добавлена");
  await sendTask(req, res, task, 201);
}

async function updateTask(req, res) {
  const filter = selectTask(req);
  const current = await Task.findOne(filter);
  if (!current) return notFound(res);
  const body = req.body ?? {};
  const changes = taskChanges(body, current);
  await prepareRelations(req.user.id, body, changes);
  const task = await Task.findOneAndUpdate(
    { ...filter, __v: current.__v }, { $set: changes, $inc: { __v: 1 } }, { returnDocument: "after", runValidators: true },
  );
  if (!task) {
    if (!await Task.exists(filter)) return notFound(res);
    return res.status(409).json({ error: "Задача изменилась в другом окне. Обнови список и повтори действие." });
  }
  const scheduled = changes.completed === true && await scheduleNext(task);
  notify(req, scheduled ? "Следующее повторение добавлено" : "Задача обновлена");
  await sendTask(req, res, task);
}

async function deleteTask(req, res) {
  const task = await Task.findOneAndDelete(selectTask(req));
  if (!task) return notFound(res);
  notify(req, "Задача удалена");
  await sendTask(req, res, task);
}

async function addSubtask(req, res) {
  const title = cleanTitle(req.body?.title);
  const task = await Task.findOneAndUpdate(selectTask(req), { $push: { subtasks: { title } } }, { returnDocument: "after" });
  if (!task) return notFound(res);
  notify(req, "Пункт добавлен");
  await sendTask(req, res, task, 201);
}

async function updateSubtask(req, res) {
  const filter = selectSubtask(req);
  if (typeof req.body?.done !== "boolean") throw badRequest("Некорректный статус пункта");
  const task = await Task.findOneAndUpdate(filter, { $set: { "subtasks.$.done": req.body.done } }, { returnDocument: "after" });
  if (!task) return notFound(res);
  notify(req, "Чек-лист обновлён");
  await sendTask(req, res, task);
}

async function deleteSubtask(req, res) {
  const task = await Task.findOneAndUpdate(
    selectSubtask(req), { $pull: { subtasks: { _id: req.params.subId } } }, { returnDocument: "after" },
  );
  if (!task) return notFound(res);
  notify(req, "Пункт удалён");
  await sendTask(req, res, task);
}

module.exports = { getTasks, getTaskById, createTask, updateTask, deleteTask, addSubtask, updateSubtask, deleteSubtask };
