import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { priorityLabels, repeatLabels } from "../dates";

export function TaskEditor({ task, projects, initialProject, defaultDate, onClose, onSave }) {
  const dialog = useRef(null);
  const [form, setForm] = useState({
    title: task?.title ?? "",
    description: task?.description ?? "",
    priority: task?.priority ?? 3,
    dueDate: task ? task.dueDate ?? "" : defaultDate,
    repeat: task?.repeat ?? "none",
    estimateMinutes: task?.estimateMinutes ?? "",
    tags: task?.tags?.join(", ") ?? "",
    project: task?.project && projects.some((project) => project.id === task.project) ? task.project : initialProject,
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const set = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (!form.title.trim()) return setError("Введите название задачи.");
    setPending(true);
    setError("");
    try {
      await onSave({
        ...form, dueDate: form.dueDate || null,
        estimateMinutes: form.estimateMinutes === "" ? null : Number(form.estimateMinutes),
        tags: form.tags.split(",").map((label) => label.trim()).filter(Boolean),
        project: form.project || null,
      });
      onClose();
    } catch (failure) {
      setError(failure.response?.data?.error || "Не удалось сохранить задачу.");
    } finally {
      setPending(false);
    }
  }

  return (
    <dialog ref={dialog} className="editor" aria-labelledby="editor-title" onCancel={(event) => {
      event.preventDefault();
      if (!pending) onClose();
    }}>
      <form onSubmit={submit}>
        <header className="editor-head">
          <h2 id="editor-title">{task ? "Редактировать задачу" : "Новая задача"}</h2>
          <button type="button" className="icon-btn" aria-label="Закрыть" onClick={onClose} disabled={pending}><Icon name="close" /></button>
        </header>
        <label className="field"><span>Название</span><input required autoFocus maxLength={120} value={form.title} onChange={(event) => set("title", event.target.value)} placeholder="Что нужно сделать?" /></label>
        <label className="field"><span>Описание</span><textarea rows={3} maxLength={2000} value={form.description} onChange={(event) => set("description", event.target.value)} placeholder="Добавить детали" /></label>
        <div className="form-grid">
          <label className="field"><span>Срок</span><input type="date" value={form.dueDate} onChange={(event) => {
            const dueDate = event.target.value;
            setForm((previous) => ({ ...previous, dueDate, repeat: dueDate ? previous.repeat : "none" }));
          }} /></label>
          <label className="field"><span>Приоритет</span><select value={form.priority} onChange={(event) => set("priority", Number(event.target.value))}>
            {priorityLabels.slice(1).map((label, index) => <option key={label} value={index + 1}>{label}</option>)}
          </select></label>
        </div>
        <div className="form-grid">
          <label className="field"><span>Оценка, минут</span><input type="number" min="1" max="1440"
            step="1" placeholder="Например, 30" value={form.estimateMinutes}
            onChange={(event) => set("estimateMinutes", event.target.value)} /></label>
          <label className="field"><span>Повторение</span><select disabled={!form.dueDate} value={form.repeat} onChange={(event) => set("repeat", event.target.value)}>
          {Object.entries(repeatLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>{!form.dueDate && <small>Укажи срок, чтобы настроить повторение.</small>}</label>
        </div>
        <label className="field"><span>Проект</span><select value={form.project || ""} onChange={(event) => set("project", event.target.value)}>
          <option value="">Без проекта</option>
          {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select></label>
        <label className="field"><span>Метки</span><input value={form.tags} maxLength={208}
          placeholder="Учёба, Дом" onChange={(event) => set("tags", event.target.value)} />
          <small>Разделяй метки запятыми.</small></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <footer className="editor-actions">
          <button type="button" className="button secondary" onClick={onClose} disabled={pending}>Отмена</button>
          <button type="submit" className="button primary" disabled={pending}>{pending ? "Сохранение…" : task ? "Сохранить" : "Добавить задачу"}</button>
        </footer>
      </form>
    </dialog>
  );
}
