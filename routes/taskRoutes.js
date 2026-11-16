const express = require("express");
const router = express.Router();
const taskController = require("../controllers/taskController");
const authMiddleware = require("../middleware/auth");

router.use(authMiddleware);

router.get("/", taskController.getTasks);
router.get("/:id", taskController.getTaskById);
router.post("/", taskController.createTask);
router.put("/:id", taskController.updateTask);
router.delete("/:id", taskController.deleteTask);
router.post("/:id/subtasks", taskController.addSubtask);
router.patch("/:id/subtasks/:subId", taskController.updateSubtask);
router.delete("/:id/subtasks/:subId", taskController.deleteSubtask);

module.exports = router;
