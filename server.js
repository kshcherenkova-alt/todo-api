require("dotenv").config();
const connectDB = require("./db");
const Task = require("./models/Task");
const Project = require("./models/Project");
const Tag = require("./models/Tag");
const catalogRouter = require("./routes/catalog");
const mongoose = require("mongoose");

const express = require("express");
const app = express();
const { createServer } = require("node:http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");

const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  },
});

const taskRoom = (owner) => `tasks:${owner}`;

io.use((socket, next) => {
  try {
    const user = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
    if (!mongoose.isObjectIdOrHexString(user.id)) throw new Error("Invalid user id");
    socket.data.owner = user.id;
    next();
  } catch {
    next(new Error("Требуется авторизация"));
  }
});

io.on("connection", (socket) => {
  const room = taskRoom(socket.data.owner);
  socket.on("tasks:join", (ack) => {
    if (typeof ack !== "function") return;

    socket.join(room);

    ack({ ok: true });
  });

});

app.set("notifyTasksChanged", (owner, action) => {
  io.to(taskRoom(owner)).emit("tasks:changed", { action });
});
const taskRoutes = require("./routes/taskRoutes");
const authRoutes = require("./routes/auth");
const cors = require("cors");
app.use(cors());

app.use(express.json());

app.use("/api/tasks", taskRoutes);
app.use("/api/projects", catalogRouter(Project, "project"));
app.use("/api/tags", catalogRouter(Tag, "tag"));
app.use("/api/auth", authRoutes);

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.name === "TaskInputError") return res.status(400).json({ error: err.message });
  if (err.name === "ValidationError" || err.name === "CastError") {
    return res.status(400).json({ error: "Проверьте данные задачи" });
  }
  console.error(err.stack);
  res.status(500).json({ error: "Внутренняя ошибка сервера" });
});

const PORT = process.env.PORT || 3000;
async function start() {
  await connectDB();
  await Promise.all([Task.init(), Project.init(), Tag.init()]);
  server.listen(PORT, () => console.log(`Сервер запущен на порту ${PORT}`));
}

start().catch((error) => {
  console.error(error);
  process.exitCode = 1;
  void mongoose.disconnect();
});
