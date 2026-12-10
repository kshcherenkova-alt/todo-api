import { useCallback, useEffect, useState } from "react";
import { addSubtask, addTask, deleteCatalogItem, deleteSubtask, deleteTask, fetchCatalog, fetchTasks, saveCatalogItem, updateSubtask, updateTask } from "./api";
import { CatalogView } from "./components/CatalogView";
import { Icon } from "./components/Icon";
import { FocusDialog } from "./components/FocusDialog";
import { Login } from "./components/Login";
import { TaskList } from "./components/TaskList";
import { RealtimeStatus } from "./components/RealtimeStatus";
import { TaskEditor } from "./components/TaskForm";
import { WeekPlanner } from "./components/WeekPlanner";
import { formatDate, formatMinutes, localDate, todayLabel, tomorrow } from "./dates";
import { focusStorageKey, newFocus, readFocus } from "./focusTimer";
import "./styles/App.css";

const views = [
  { key: "today", label: "Сегодня", icon: "today", empty: "На сегодня задач нет" },
  { key: "week", label: "План недели", icon: "calendar" },
  { key: "upcoming", label: "Предстоящие", icon: "calendar", empty: "Будущих задач пока нет" },
  { key: "all", label: "Все задачи", icon: "list", empty: "Задач пока нет" },
  { key: "done", label: "Выполненные", icon: "history", empty: "Выполненных задач пока нет" },
  { key: "projects", label: "Проекты", icon: "folder" },
  { key: "tags", label: "Теги", icon: "tag" },
];

function currentView() {
  const key = window.location.hash.slice(1);
  return views.some((item) => item.key === key) ? key : "today";
}

function orderTasks(a, b) {
  return Number(a.completed) - Number(b.completed)
    || (a.dueDate || "9999").localeCompare(b.dueDate || "9999")
    || b.priority - a.priority
    || a.createdAt.localeCompare(b.createdAt);
}

function Sidebar({ view, counts, onChange, onLogout, refresh }) {
  return (
    <aside className="sidebar">
      <div className="wordmark"><span><Icon name="logo" size={22} /></span>Планер</div>
      <nav aria-label="Разделы планера">
        {views.map(({ key, label, icon }) => (
          <button key={key} type="button" className={view === key ? "nav-item selected" : "nav-item"}
            aria-current={view === key ? "page" : undefined} onClick={() => onChange(key)}>
            <Icon name={icon} /><span>{label}</span>{counts[key] !== undefined && <small>{counts[key]}</small>}
          </button>
        ))}
      </nav>
      <div className="sidebar-footer">
        <RealtimeStatus onTasksChanged={refresh} />
        <button className="nav-item logout" type="button" onClick={onLogout}><Icon name="logout" />Выйти</button>
      </div>
    </aside>
  );
}

function Overview({ dueToday, overdue, upcoming, onUpcoming }) {
  const done = dueToday.filter((task) => task.completed).length;
  const progress = dueToday.length ? Math.round(done / dueToday.length * 100) : 0;
  const planned = dueToday.filter((task) => !task.completed).reduce((total, task) => total + (task.estimateMinutes || 0), 0);
  return (
    <aside className="overview" aria-label="Обзор задач">
      <section className="overview-card progress-card">
        <h2>План на день</h2>
        <strong className="progress-number">{progress}<span>%</span></strong>
        <div className="day-progress" role="progressbar" aria-label="Выполнено за сегодня" aria-valuenow={progress}>
          <span style={{ width: `${progress}%` }} />
        </div>
        <p>Выполнено <strong>{done} из {dueToday.length}</strong></p>
        <div className="overview-stats">
          <span>Осталось <strong>{dueToday.length - done}</strong></span>
          <span>Просрочено <strong className={overdue ? "overdue-number" : ""}>{overdue}</strong></span>
        </div>
        {planned > 0 && <p className="planned-time"><Icon name="clock" size={15} /> Осталось по оценкам <strong>{formatMinutes(planned)}</strong></p>}
      </section>
      <section className="overview-card next-card">
        <h2>Ближайшие сроки</h2>
        {upcoming.length ? <ul>{upcoming.slice(0, 3).map((task) => <li key={task.id}>
          <time dateTime={task.dueDate}>{formatDate(task.dueDate)}</time><span>{task.title}</span>
        </li>)}</ul> : <p>Предстоящих задач нет.</p>}
        {upcoming.length > 0 && <button className="text-button" type="button" onClick={onUpcoming}>Все предстоящие <Icon name="arrow" size={16} /></button>}
      </section>
    </aside>
  );
}

function Planner({ onLogout }) {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [catalogTags, setCatalogTags] = useState([]);
  const [view, setView] = useState(currentView);
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const [project, setProject] = useState("");
  const [editor, setEditor] = useState(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [revision, setRevision] = useState(0);
  const [today, setToday] = useState(localDate);
  const [focusKey] = useState(focusStorageKey);
  const [focus, setFocus] = useState(() => readFocus(focusKey));
  const [showFocus, setShowFocus] = useState(false);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  const saveFocus = useCallback((session) => {
    setFocus(session);
    if (!focusKey) return;
    if (session) localStorage.setItem(focusKey, JSON.stringify(session));
    else localStorage.removeItem(focusKey);
  }, [focusKey]);

  useEffect(() => {
    const change = () => {
      setView(currentView());
      setQuery("");
      setTag("");
      setProject("");
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);

  useEffect(() => {
    const sync = (event) => {
      if (event.key === focusKey) setFocus(readFocus(focusKey));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [focusKey]);

  useEffect(() => {
    const timer = setInterval(() => setToday(localDate()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([fetchTasks("", controller.signal), fetchCatalog("projects", controller.signal), fetchCatalog("tags", controller.signal)]).then(([taskList, projectList, tagList]) => {
      if (controller.signal.aborted) return;
      setTasks(taskList.data);
      setProjects(projectList.data);
      setCatalogTags(tagList.data);
      setError("");
      setReady(true);
    }).catch(() => {
      if (controller.signal.aborted) return;
      setError("Не удалось загрузить задачи.");
    });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(""), 4800);
    return () => clearTimeout(timer);
  }, [feedback]);

  async function mutate(request) {
    try {
      await request();
      return true;
    } catch (failure) {
      setFeedback(failure.response?.data?.error || "Действие не выполнено. Попробуй ещё раз.");
      return false;
    } finally {
      refresh();
    }
  }

  const openEditor = (task = null, defaultDate = view === "today" ? today : view === "upcoming" ? tomorrow() : "") => {
    setEditor({ task, defaultDate });
  };
  const openFocus = (id) => {
    if (focus?.taskId !== id) {
      if (focus?.endsAt > Date.now() && !window.confirm("Заменить текущую фокус-сессию?")) return;
      saveFocus(newFocus(id));
    }
    setShowFocus(true);
  };
  const changeView = (key) => {
    setView(key);
    if (window.location.hash !== `#${key}`) window.history.pushState(null, "", `#${key}`);
    setQuery("");
    setTag("");
    setProject("");
  };
  const dueToday = tasks.filter((task) => task.dueDate === today);
  const overdue = tasks.filter((task) => task.dueDate && task.dueDate < today && !task.completed);
  const upcoming = tasks.filter((task) => task.dueDate > today && !task.completed).sort(orderTasks);
  const lists = { today: [...overdue, ...dueToday], upcoming, all: tasks, done: tasks.filter((task) => task.completed) };
  const counts = Object.fromEntries(Object.entries(lists).map(([key, list]) => [key, list.length]));
  const selected = views.find((item) => item.key === view);
  const search = query.trim().toLocaleLowerCase("ru");
  const tags = new Map(catalogTags.map((item) => [item.key, item.name]));
  const projectNames = new Map(projects.map((item) => [item.id, item]));
  const activeTag = tags.has(tag) ? tag : "";
  const activeProject = project === "unassigned" || projectNames.has(project) ? project : "";
  const catalog = view === "projects" || view === "tags";
  const source = view === "week" ? tasks : lists[view] ?? [];
  const visible = source.filter((task) => {
    const labels = (task.tags ?? []).map((label) => label.toLocaleLowerCase("ru"));
    const taskProject = projectNames.has(task.project) ? task.project : "unassigned";
    return (!activeTag || labels.includes(activeTag))
      && (!activeProject || taskProject === activeProject)
      && `${task.title} ${task.description || ""} ${labels.join(" ")}`.toLocaleLowerCase("ru").includes(search);
  }).sort(orderTasks);
  const focusTask = tasks.find((task) => task.id === focus?.taskId && !task.completed);
  const toggleStep = (id, subId, done) => mutate(() => updateSubtask(id, subId, done));

  return (
    <div className="planner">
      <Sidebar view={view} counts={counts} onChange={changeView} onLogout={onLogout} refresh={refresh} />
      <main className="workspace">
        <header className="workspace-header">
          <div><p className="agenda-date">{todayLabel()}</p><h1>{selected.label}</h1></div>
          <div className="header-actions">
            {focusTask && <button type="button" className="button secondary" onClick={() => setShowFocus(true)}><Icon name="focus" />К таймеру</button>}
            <button type="button" className="button primary" onClick={() => openEditor()}><Icon name="plus" />Новая задача</button>
          </div>
        </header>
        {catalog ? (
          ready ? <CatalogView key={view} kind={view} items={view === "projects" ? projects : catalogTags} tasks={tasks}
            onSave={(id, name) => mutate(() => saveCatalogItem(view, id, name))}
            onDelete={(id) => mutate(() => deleteCatalogItem(view, id))}
            onOpen={(item) => {
              changeView("all");
              if (view === "projects") setProject(item.id);
              else setTag(item.key);
            }} />
            : <div className="state" role="status">{error || "Загрузка…"}</div>
        ) : <div className={view === "week" ? "workspace-grid week-layout" : "workspace-grid"}>
          <section className="task-section" aria-label={selected.label}>
            <div className="task-filters">
              <label className="search"><Icon name="search" size={19} /><input type="search" value={query} placeholder="Найти задачу"
                aria-label="Найти задачу" onChange={(event) => setQuery(event.target.value)} /></label>
              {tags.size > 0 && <select className="tag-filter" aria-label="Фильтр по метке" value={activeTag} onChange={(event) => setTag(event.target.value)}>
                <option value="">Все метки</option>
                {[...tags].sort((a, b) => a[1].localeCompare(b[1], "ru")).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>}
              {projects.length > 0 && <select className="tag-filter" aria-label="Фильтр по проекту" value={activeProject} onChange={(event) => setProject(event.target.value)}>
                <option value="">Все проекты</option>
                <option value="unassigned">Без проекта</option>
                {projects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>}
            </div>
            {error && <div className="state" role="alert"><p>{error}</p><button type="button" className="button secondary" onClick={refresh}>Повторить</button></div>}
            {!error && !ready && <div className="state" role="status">Загрузка задач…</div>}
            {ready && view === "week" && <WeekPlanner tasks={visible} today={today} onCreate={(date) => openEditor(null, date)}
              onEdit={openEditor} onMove={(id, date) => mutate(() => updateTask(id, { dueDate: date }))} onFocus={openFocus} />}
            {ready && view !== "week" && visible.length > 0 && <TaskList tasks={visible} today={today} projects={projectNames} onEdit={openEditor} onFocus={openFocus}
                onUpdate={(id, data) => mutate(() => updateTask(id, data))}
                onDelete={(id) => mutate(() => deleteTask(id))}
                onAddStep={(id, title) => mutate(() => addSubtask(id, title))}
                onToggleStep={toggleStep}
                onDeleteStep={(id, subId) => mutate(() => deleteSubtask(id, subId))} />}
            {ready && view !== "week" && !error && visible.length === 0 && <div className="state empty">
              <span className="empty-icon"><Icon name={search || activeTag || activeProject ? "search" : selected.icon} size={29} /></span>
              <h2>{search || activeTag || activeProject ? "Ничего не найдено" : selected.empty}</h2>
              {search || activeTag || activeProject ? <button className="button secondary" type="button" onClick={() => { setQuery(""); setTag(""); setProject(""); }}>Сбросить фильтры</button>
                : view !== "done" && <button className="button secondary" type="button" onClick={() => openEditor()}>Добавить задачу</button>}
            </div>}
          </section>
          {view !== "week" && <Overview dueToday={dueToday} overdue={overdue.length} upcoming={upcoming} onUpcoming={() => changeView("upcoming")} />}
        </div>}
      </main>
      {editor && <TaskEditor task={editor.task} defaultDate={editor.defaultDate} projects={projects}
        initialProject={!editor.task && projectNames.has(activeProject) ? activeProject : ""}
        onClose={() => setEditor(null)} onSave={async (data) => {
          if (editor.task) await updateTask(editor.task.id, data);
          else await addTask(data);
          refresh();
        }} />}
      {showFocus && focusTask && <FocusDialog key={focusTask.id} task={focusTask} session={focus} onSession={saveFocus}
        onClose={() => setShowFocus(false)} onToggleStep={toggleStep} onComplete={async (id) => {
          if (await mutate(() => updateTask(id, { completed: true }))) {
            saveFocus(null);
            setShowFocus(false);
          }
        }} />}
      {feedback && <div className="toast" role="alert">{feedback}</div>}
    </div>
  );
}

export default function App() {
  const [authed, setAuthed] = useState(() => !!localStorage.getItem("token"));
  useEffect(() => {
    const expire = () => setAuthed(false);
    window.addEventListener("auth-expired", expire);
    return () => window.removeEventListener("auth-expired", expire);
  }, []);
  if (!authed) return <Login onSuccess={() => setAuthed(true)} />;
  return <Planner onLogout={() => {
    localStorage.removeItem("token");
    setAuthed(false);
  }} />;
}
