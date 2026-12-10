const test = require("node:test");
const assert = require("node:assert/strict");
const { isDate, nextDueDate } = require("../models/taskSchedule");

test("recognizes real calendar dates", () => {
  assert.equal(isDate("2028-02-29"), true);
  assert.equal(isDate("2027-02-29"), false);
  assert.equal(isDate("2027-2-09"), false);
});

test("daily and weekly repeats cross calendar boundaries", () => {
  assert.equal(nextDueDate("2026-12-31", "daily"), "2027-01-01");
  assert.equal(nextDueDate("2027-02-25", "weekly"), "2027-03-04");
});

test("monthly repeat preserves the chosen day after a short month", () => {
  assert.equal(nextDueDate("2027-01-31", "monthly", 31), "2027-02-28");
  assert.equal(nextDueDate("2027-02-28", "monthly", 31), "2027-03-31");
  assert.equal(nextDueDate("2028-01-31", "monthly", 31), "2028-02-29");
});
