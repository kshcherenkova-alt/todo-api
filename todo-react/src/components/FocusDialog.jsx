import { useEffect, useRef, useState } from "react";
import { newFocus, secondsLeft } from "../focusTimer";
import { Icon } from "./Icon";

export function FocusDialog({ task, session, onSession, onClose, onComplete, onToggleStep }) {
  const dialog = useRef(null);
  const lastEnd = useRef(null);
  const [time, setTime] = useState(Date.now);
  const [pending, setPending] = useState(false);
  const remaining = secondsLeft(session, time);
  const running = session.endsAt !== null && remaining > 0;
  const clock = [Math.floor(remaining / 60), remaining % 60].map((value) => String(value).padStart(2, "0")).join(":");
  const progress = (session.duration * 60 - remaining) / (session.duration * 60);
  const steps = task.subtasks ?? [];

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => setTime(Date.now()), 250);
    return () => clearInterval(interval);
  }, [running]);

  useEffect(() => {
    if (remaining === 0 && session.endsAt !== null && lastEnd.current !== session.endsAt) {
      lastEnd.current = session.endsAt;
      onSession({ ...session, remaining: 0, endsAt: null });
    }
  }, [remaining, session, onSession]);

  function toggle() {
    const now = Date.now();
    setTime(now);
    if (running) onSession({ ...session, remaining: secondsLeft(session, now), endsAt: null });
    else {
      const length = secondsLeft(session, now) || session.duration * 60;
      onSession({ ...session, remaining: length, endsAt: now + length * 1000 });
    }
  }

  return (
    <dialog ref={dialog} className="editor focus-dialog" aria-labelledby="focus-title" onCancel={(event) => {
      event.preventDefault();
      onClose();
    }}>
      <header className="editor-head">
        <h2 id="focus-title">Режим фокуса</h2>
        <button type="button" className="icon-btn" aria-label="Свернуть фокус" onClick={onClose}><Icon name="close" /></button>
      </header>
      <p className="focus-task-title">{task.title}</p>
      <div className="focus-clock" style={{ "--focus-progress": `${progress * 100}%` }}>
        <div>
          <output role="timer" aria-label="Осталось времени">{clock}</output>
          <span aria-live="polite">{remaining === 0 ? "Сессия завершена" : running ? "В фокусе" : "Готово к запуску"}</span>
        </div>
      </div>
      <div className="focus-presets" aria-label="Длительность">
        {[15, 25, 50].map((duration) => <button key={duration} type="button" className="button secondary"
          aria-pressed={session.duration === duration} disabled={running}
          onClick={() => onSession(newFocus(task.id, duration))}>{duration} мин</button>)}
      </div>
      <div className="focus-controls">
        <button type="button" className="button primary" onClick={toggle}>
          {running ? "Пауза" : remaining > 0 && remaining < session.duration * 60 ? "Продолжить" : "Старт"}
        </button>
        <button type="button" className="button secondary" onClick={() => onSession(newFocus(task.id, session.duration))}>Сбросить</button>
      </div>
      {steps.length > 0 && <div className="checklist focus-checklist"><h3>Чек-лист</h3><ul>{steps.map((step) => (
        <li key={step._id}><label><input type="checkbox" checked={step.done} disabled={pending}
          onChange={async () => {
            setPending(true);
            try { await onToggleStep(task.id, step._id, !step.done); }
            finally { setPending(false); }
          }} /><span>{step.title}</span></label></li>
      ))}</ul></div>}
      <footer className="editor-actions">
        <button type="button" className="button secondary" onClick={onClose}>Свернуть</button>
        <button type="button" className="button primary" disabled={pending} onClick={async () => {
          setPending(true);
          try { await onComplete(task.id); }
          finally { setPending(false); }
        }}>Выполнить задачу</button>
      </footer>
    </dialog>
  );
}
