export function focusStorageKey() {
  try {
    const encoded = localStorage.getItem("token").split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { id } = JSON.parse(atob(encoded));
    return typeof id === "string" ? `planner.focus.${id}` : null;
  } catch {
    return null;
  }
}

export function readFocus(key) {
  if (!key) return null;
  try {
    const session = JSON.parse(localStorage.getItem(key));
    if (typeof session?.taskId !== "string" || ![15, 25, 50].includes(session.duration)) return null;
    if (!Number.isInteger(session.remaining) || session.remaining < 0 || session.remaining > session.duration * 60) return null;
    if (session.endsAt !== null && !Number.isFinite(session.endsAt)) return null;
    return session;
  } catch {
    return null;
  }
}

export function newFocus(taskId, duration = 25) {
  return { taskId, duration, remaining: duration * 60, endsAt: null };
}

export function secondsLeft(session, time) {
  return session.endsAt === null ? session.remaining
    : Math.max(0, Math.min(session.duration * 60, Math.ceil((session.endsAt - time) / 1000)));
}
