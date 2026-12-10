const shortDate = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", timeZone: "UTC" });
const headerDate = new Intl.DateTimeFormat("ru-RU", { weekday: "long", day: "numeric", month: "long" });

export function localDate(date = new Date()) {
  const part = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${part(date.getMonth() + 1)}-${part(date.getDate())}`;
}

export function tomorrow() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return localDate(date);
}

export function shiftDay(value, offset) {
  const date = new Date(value + "T12:00:00");
  date.setDate(date.getDate() + offset);
  return localDate(date);
}

export function weekStart(value) {
  const weekday = new Date(value + "T12:00:00").getDay();
  return shiftDay(value, -((weekday + 6) % 7));
}

export function formatMinutes(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours ? `${hours} ч${rest ? ` ${rest} мин` : ""}` : `${rest} мин`;
}

export const formatDate = (value) => shortDate.format(new Date(value + "T00:00:00Z"));
export const todayLabel = () => headerDate.format(new Date());

export const repeatLabels = {
  none: "Без повтора",
  daily: "Каждый день",
  weekly: "Каждую неделю",
  monthly: "Каждый месяц",
};

export const priorityLabels = ["", "Очень низкий", "Низкий", "Обычный", "Высокий", "Срочный"];
