import { PlannerTask } from "./TaskItem";

export function TaskList({ tasks, ...actions }) {
  return <ul className="task-list">{tasks.map((task) => (
    <PlannerTask key={task.id} task={task} {...actions} />
  ))}</ul>;
}
