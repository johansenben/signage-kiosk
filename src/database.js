import Database from 'better-sqlite3';
import fs from 'node:fs';
import { tryCatch } from './util.js';

export const defaultUrl = "/default";

const db = new Database("data/database.db");
db.pragma("journal_mode = WAL"); // Recommended for better performance
db.pragma("foreign_keys = ON");  // Enforce foreign key constraints

db.function("regexp", { deterministic: true }, (regex, text) => {
  if (text === null) return 0;
  return new RegExp(regex).test(String(text)) ? 1 : 0;
});
db.function('is_current_schedule', { deterministic: true }, 
  (schedule_type, day, time_type, time_start, duration, interval, interval_end) => {
    const now = new Date();
    const minutesSinceMidnight = (now.getHours() * 60) + now.getMinutes();
    switch (schedule_type) {
      case "daily":
        break;
      case "weekly":
        const weekday = now.getDay();
        if (day !== ''+weekday)
          return 0;
        break;
      case "date":
        if (now.toLocaleDateString('en-CA') !== day)
          return 0;
        break;
    }
    switch (time_type) {
      case "fixed":
        if (minutesSinceMidnight < time_start || minutesSinceMidnight >= time_start + duration)
          return 0;
        break;
      case "interval":
        if (minutesSinceMidnight >= interval_end || minutesSinceMidnight < time_start)
          return 0;
        const timeSinceLastInt = (minutesSinceMidnight - time_start) % interval;
        if (timeSinceLastInt >= duration)
          return 0;
        break;
    }
    return 1;
  }
);
db.function('minutes_since_start', { deterministic: true }, 
  (schedule_type, day, time_type, time_start, duration, interval, interval_end) => { 
    const now = new Date();
    const minutesSinceMidnight = (now.getHours() * 60) + now.getMinutes();
    switch (schedule_type) {
      case "daily":
        break;
      case "weekly":
        const weekday = now.getDay();
        if (day !== ''+weekday)
          return -1;
        break;
      case "date":
        if (now.toLocaleDateString('en-CA') !== day)
          return -1;
        break;
    }
    switch (time_type) {
      case "fixed":
        if (minutesSinceMidnight < time_start || minutesSinceMidnight >= time_start + duration)
          return -1;
        return minutesSinceMidnight - time_start;
      case "interval":
        if (minutesSinceMidnight >= interval_end || minutesSinceMidnight < time_start)
          return -1;
        const timeSinceLastInt = (minutesSinceMidnight - time_start) % interval;
        if (timeSinceLastInt >= duration)
          return -1;
        return timeSinceLastInt;
    }
  }
)

let groupSQL = {}
let scheduleSQL = {}

export const initDB = () => {
  const seedSql = fs.readFileSync("seed.sql", 'utf8');
  db.exec(seedSql);

  groupSQL.addGroup = db.prepare("INSERT INTO groups (name, url, schedule_type) VALUES (?, ?, ?)");
  groupSQL.getGroups = db.prepare("SELECT * FROM groups")
  groupSQL.getGroupByName = db.prepare("SELECT * FROM groups WHERE name = ?");
  groupSQL.setGroupURL = db.prepare("UPDATE groups SET url = ? WHERE name = ?");
  groupSQL.setScheduleType = db.prepare("UPDATE groups SET schedule_type = ? WHERE name = ?"); 
  groupSQL.deleteGroup = db.prepare("DELETE FROM groups WHERE name = ?");

  scheduleSQL.addSchedule = db.prepare("INSERT INTO SCHEDULES (url, group_id, schedule_type, day, time_type, time_start, duration, interval, interval_end) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
  scheduleSQL.getSchedules = db.prepare("SELECT * FROM schedules WHERE group_id = ?");
  scheduleSQL.getCurrentSchedules = db.prepare(
    "SELECT *, minutes_since_start(schedule_type, day, time_type, time_start, duration, interval, interval_end) AS sinceStart "+
    "FROM schedules WHERE group_id = ? AND sinceStart != -1 "+
    "ORDER BY "+
    "sinceStart ASC, "+
    "CASE time_type WHEN 'fixed' THEN 1 ELSE 2 END ASC, "+
    "CASE schedule_type WHEN 'date' THEN 1 WHEN 'weekly' THEN 2 ELSE 3 END ASC" 
  ); 

}

export const addGroup = (name, url = "/default", schedule_type = "fixed") => tryCatch(() => groupSQL.addGroup.run(name, url, schedule_type))[0] !== undefined;
export const getGroups = () => tryCatch(() => {
  const groups = groupSQL.getGroups.all();
  return Object.fromEntries(groups.map(({ name, url, schedule_type }) => [name, { url, schedule_type }]))
})[0] ?? [];
export const getGroupByName = (name) => tryCatch(() => groupSQL.getGroupByName.get(name))[0];
export const groupExists = (name) => getGroupByName(name) !== undefined;
export const setGroupURL = (name, newURL) => tryCatch(() => groupSQL.setGroupURL.run(newURL, name))[1] === undefined;
export const setScheduleType = (name, scheduleType) => tryCatch(() => groupSQL.setScheduleType.run(scheduleType, name))[1] === undefined;
export const deleteGroup = (name) => tryCatch(() => groupSQL.deleteGroup.run(name))[1] === undefined;

const getCurrentSchedules = (groupName) => tryCatch(() => {
  const groupID = groupSQL.getGroupByName.get(groupName)?.group_id;
  if (!groupID)
    return [];
  return scheduleSQL.getCurrentSchedules.all(groupID) ?? [];
})[0] ?? [];
//   {
//   try {
//     const groupID = groupSQL.getGroupByName.get(groupName)?.group_id;
//     if (!groupID)
//       return [];
//     return scheduleSQL.getCurrentSchedules.all(groupID) ?? [];
//   } catch (error) {
//     return [];
//   }
// }

export const getGroupURL = (groupName) => {
  const group = getGroupByName(groupName);
  if (group.schedule_type === "fixed")
    return getGroupByName(group)?.url ?? defaultUrl;
  const schedules = getCurrentSchedules(groupName);
  return schedules[0]?.url ?? defaultUrl;
}
export const getAllSchedules = (groupName) => tryCatch(() => {
  const groupID = groupSQL.getGroupByName.get(groupName)?.group_id;
  if (!groupID)
    return undefined;
  return scheduleSQL.getSchedules.all(groupID);
})[0];
//   {
//   try {
//     const groupID = groupSQL.getGroupByName.get(groupName)?.group_id;
//     if (!groupID)
//       return undefined;
//     return scheduleSQL.getSchedules.all(groupID)
//   } catch (error) {console.error(error)
//     return undefined;
//   }
// }