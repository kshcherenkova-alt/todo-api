const repeats = new Set(["none", "daily", "weekly", "monthly"]);

function isDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function nextDueDate(value, repeat, repeatDay) {
  const date = new Date(value + "T00:00:00Z");
  if (repeat === "monthly") {
    const day = repeatDay || date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + 1);
    const last = new Date(date);
    last.setUTCMonth(last.getUTCMonth() + 1, 0);
    date.setUTCDate(Math.min(day, last.getUTCDate()));
  } else {
    date.setUTCDate(date.getUTCDate() + (repeat === "weekly" ? 7 : 1));
  }
  return date.toISOString().slice(0, 10);
}

module.exports = { repeats, isDate, nextDueDate };
