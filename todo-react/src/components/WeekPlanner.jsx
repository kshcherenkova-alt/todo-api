import { useState } from "react";
import { formatDate, formatMinutes, shiftDay, weekStart } from "../dates";
import { Icon } from "./Icon";

const weekdays = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];

function WeekTask({ task, dates, onEdit, onMove, onFocus }) {
  const [moving, setMoving] = useState(false);
  return (
    <li className={`week-task ${task.completed ? "is-complete" : ""}`}>
      <button type="button" className="week-task-title" onClick={() => onEdit(task)}>{task.title}</button>
      {task.estimateMinutes && <small><Icon name="clock" size={13} />{formatMinutes(task.estimateMinutes)}</small>}
      {!task.completed && <div className="week-task-actions">
        <select aria-label={`Перенести: ${task.title}`} value={task.dueDate} disabled={moving} onChange={async (event) => {
          setMoving(true);
          try { await onMove(task.id, event.target.value); }
          finally { setMoving(false); }
        }}>
          {dates.map((date, index) => <option key={date} value={date}>
            {date === task.dueDate ? "Перенести" : `${weekdays[index]} · ${formatDate(date)}`}
          </option>)}
        </select>
        <button type="button" className="icon-btn" title="Начать фокус" aria-label={`Начать фокус: ${task.title}`}
          onClick={() => onFocus(task.id)}><Icon name="focus" size={16} /></button>
      </div>}
    </li>
  );
}

export function WeekPlanner({ tasks, today, onCreate, ...actions }) {
  const [offset, setOffset] = useState(0);
  const start = shiftDay(weekStart(today), offset * 7);
  const dates = weekdays.map((_, index) => shiftDay(start, index));
  const workload = tasks.filter((task) => dates.includes(task.dueDate) && !task.completed);
  const estimated = workload.reduce((total, task) => total + (task.estimateMinutes || 0), 0);

  return (
    <section className="week-planner" aria-label="План недели">
      <div className="week-toolbar">
        <div className="week-navigation">
          <button type="button" className="icon-btn" aria-label="Предыдущая неделя" onClick={() => setOffset((value) => value - 1)}><Icon name="left" /></button>
          <h2>{formatDate(start)} – {formatDate(dates[6])}</h2>
          <button type="button" className="icon-btn" aria-label="Следующая неделя" onClick={() => setOffset((value) => value + 1)}><Icon name="chevron" /></button>
          {offset !== 0 && <button type="button" className="text-button" onClick={() => setOffset(0)}>Эта неделя</button>}
        </div>
        <p>{estimated ? <><Icon name="clock" size={16} />Запланировано {formatMinutes(estimated)}</> : "У задач на этой неделе нет оценки времени"}</p>
      </div>
      <div className="week-grid">
        {dates.map((date, index) => {
          const daily = tasks.filter((task) => task.dueDate === date);
          const planned = daily.filter((task) => !task.completed).reduce((total, task) => total + (task.estimateMinutes || 0), 0);
          return (
            <section className={`week-day ${date === today ? "current-day" : ""}`} key={date} aria-label={`${weekdays[index]}, ${formatDate(date)}`}>
              <header>
                <div><h3>{weekdays[index]}</h3><time dateTime={date}>{formatDate(date)}</time></div>
                <button type="button" className="icon-btn" aria-label={`Добавить задачу на ${formatDate(date)}`} onClick={() => onCreate(date)}><Icon name="plus" size={17} /></button>
              </header>
              {planned > 0 && <p className="week-load">{formatMinutes(planned)}</p>}
              {daily.length ? <ul>{daily.map((task) => <WeekTask key={task.id} task={task} dates={dates} {...actions} />)}</ul> : <p className="week-empty">Нет задач</p>}
            </section>
          );
        })}
      </div>
    </section>
  );
}
