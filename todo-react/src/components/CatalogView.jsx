import { useState } from "react";
import { Icon } from "./Icon";

export function CatalogView({ kind, items, tasks, onSave, onDelete, onOpen }) {
  const isProject = kind === "projects";
  const label = isProject ? "проекта" : "тега";
  const icon = isProject ? "folder" : "tag";
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(null);
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!name.trim()) return;
    setPending(true);
    try {
      if (await onSave(editing, name.trim())) {
        setEditing(null);
        setName("");
      }
    } finally { setPending(false); }
  }

  return <section className="catalog" aria-label={isProject ? "Управление проектами" : "Управление тегами"}>
    <form className="catalog-form" onSubmit={submit}>
      <label className="field">
        <span>{editing ? `Новое название ${label}` : `Название ${label}`}</span>
        <input value={name} onChange={(event) => setName(event.target.value)} required maxLength={isProject ? 60 : 24}
          placeholder={isProject ? "Например, Курсовая" : "Например, Учёба"} />
      </label>
      {editing && <button className="button secondary" type="button" disabled={pending} onClick={() => {
        setEditing(null);
        setName("");
      }}>Отмена</button>}
      <button className="button primary" disabled={pending || !name.trim()} type="submit">
        <Icon name={editing ? "check" : "plus"} size={17} />{editing ? "Сохранить" : isProject ? "Создать проект" : "Создать тег"}
      </button>
    </form>
    {items.length > 0 ? <ul className="catalog-list">{items.map((item) => {
      const count = tasks.filter((task) => isProject ? task.project === item.id : task.tags?.includes(item.name)).length;
      return <li key={item.id}>
        <span className="catalog-icon"><Icon name={icon} size={19} /></span>
        <div className="catalog-name"><h2>{item.name}</h2><p>Задач: {count}</p></div>
        <button className="text-button" type="button" onClick={() => onOpen(item)}>Открыть задачи</button>
        <button className="icon-btn" type="button" aria-label={`Переименовать: ${item.name}`} disabled={pending} onClick={() => {
          setName(item.name);
          setEditing(item.id);
        }}><Icon name="edit" size={17} /></button>
        <button className="icon-btn danger" type="button" aria-label={`Удалить: ${item.name}`} disabled={pending} onClick={async () => {
          if (!window.confirm(`Удалить «${item.name}»? Сами задачи останутся в списке.`)) return;
          setPending(true);
          try {
            if (await onDelete(item.id) && editing === item.id) {
              setEditing(null);
              setName("");
            }
          } finally { setPending(false); }
        }}><Icon name="trash" size={17} /></button>
      </li>;
    })}</ul> : <div className="state empty"><span className="empty-icon"><Icon name={icon} size={28} /></span>
      <h2>{isProject ? "Проектов пока нет" : "Тегов пока нет"}</h2>
    </div>}
  </section>;
}
