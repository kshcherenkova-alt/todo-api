import { useId, useState } from "react";
import { Icon } from "./Icon";
import { formatDate, formatMinutes, priorityLabels, repeatLabels, tomorrow } from "../dates";

export function PlannerTask({ task, today, projects, onEdit, onUpdate, onDelete, onAddStep, onToggleStep, onDeleteStep, onFocus }) {
  const [expanded, setExpanded] = useState(false);
  const [pending, setPending] = useState(false);
  const [step, setStep] = useState("");
  const panel = useId();
  const steps = task.subtasks ?? [];
  const finished = steps.filter((item) => item.done).length;
  const overdue = task.dueDate && task.dueDate < today && !task.completed;
  const nextDay = tomorrow();
  const project = projects.get(task.project);

  async function apply(action) {
    setPending(true);
    try {
      return await action();
    } finally {
      setPending(false);
    }
  }

  return (
    <li className={`task-card ${task.completed ? "is-complete" : ""}`}>
      <div className="task-content">
        <button type="button" className="task-check" aria-pressed={task.completed} disabled={pending}
          aria-label={`${task.completed ? "Вернуть в работу" : "Выполнить"}: ${task.title}`}
          onClick={() => apply(() => onUpdate(task.id, { completed: !task.completed }))}>
          {task.completed && <Icon name="check" size={15} />}
        </button>
        <div className="task-body">
          <h3>{task.title}</h3>
          {task.description && <p className="task-description">{task.description}</p>}
          <div className="task-meta">
            {task.dueDate && <span className={`chip ${overdue ? "chip-overdue" : task.dueDate === today ? "chip-today" : ""}`}>
              <Icon name="calendar" size={14} />
              {overdue ? `Просрочено · ${formatDate(task.dueDate)}` : task.dueDate === today ? "Сегодня" : formatDate(task.dueDate)}
            </span>}
            {task.priority >= 4 && <span className="chip chip-priority"><Icon name="flag" size={14} />{priorityLabels[task.priority]}</span>}
            {task.repeat && task.repeat !== "none" && <span className="chip chip-repeat"><Icon name="repeat" size={14} />{repeatLabels[task.repeat]}</span>}
            {task.estimateMinutes && <span className="chip"><Icon name="clock" size={14} />{formatMinutes(task.estimateMinutes)}</span>}
            {project && <span className="chip chip-project"><Icon name="folder" size={14} />{project.name}</span>}
            {(task.tags ?? []).map((tag) => <span className="chip chip-tag" key={tag}>{tag}</span>)}
            <button className="text-button checklist-toggle" type="button" aria-expanded={expanded} aria-controls={panel}
              onClick={() => setExpanded(!expanded)}>
              <Icon name="list" size={15} />{steps.length ? `Чек-лист ${finished}/${steps.length}` : "Чек-лист"}
              <Icon name={expanded ? "down" : "chevron"} size={13} />
            </button>
          </div>
        </div>
        <div className="task-actions">
          {!task.completed && <button type="button" className="icon-btn focus-action" title="Начать фокус" aria-label={`Начать фокус: ${task.title}`}
            onClick={() => onFocus(task.id)}><Icon name="focus" size={18} /></button>}
          {!task.completed && task.dueDate !== nextDay && <button type="button" className="text-button tomorrow-button"
            disabled={pending} onClick={() => apply(() => onUpdate(task.id, { dueDate: nextDay }))}>На завтра</button>}
          <button type="button" className="icon-btn" title="Редактировать" aria-label={`Редактировать: ${task.title}`}
            disabled={pending} onClick={() => onEdit(task)}><Icon name="edit" size={17} /></button>
          <button type="button" className="icon-btn danger" title="Удалить" aria-label={`Удалить: ${task.title}`}
            disabled={pending} onClick={() => {
              if (window.confirm(`Удалить задачу «${task.title}»?`)) void apply(() => onDelete(task.id));
            }}><Icon name="trash" size={17} /></button>
        </div>
      </div>
      {expanded && <div className="checklist" id={panel}>
        {steps.length > 0 && <ul>{steps.map((item) => <li key={item._id}>
          <label><input type="checkbox" checked={item.done} disabled={pending}
            onChange={() => apply(() => onToggleStep(task.id, item._id, !item.done))} /><span>{item.title}</span></label>
          <button type="button" className="icon-btn danger" aria-label={`Удалить пункт: ${item.title}`} disabled={pending}
            onClick={() => apply(() => onDeleteStep(task.id, item._id))}><Icon name="close" size={15} /></button>
        </li>)}</ul>}
        <form onSubmit={async (event) => {
          event.preventDefault();
          if (!step.trim()) return;
          if (await apply(() => onAddStep(task.id, step.trim()))) setStep("");
        }}>
          <input aria-label="Название пункта" placeholder="Добавить пункт…" value={step} maxLength={120}
            onChange={(event) => setStep(event.target.value)} />
          <button className="icon-btn" type="submit" aria-label="Добавить пункт" disabled={pending || !step.trim()}><Icon name="plus" size={19} /></button>
        </form>
      </div>}
    </li>
  );
}
