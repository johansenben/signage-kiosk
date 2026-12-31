import Database from 'better-sqlite3';
import fs from 'node:fs';
import { tryCatch } from './util.js';

export const defaultUrl = "/default";

const db = new Database("data/database.db");


export let groupSQL = {}
export let scheduleSQL = {}


export const initDB = (database = db) => {
  database.pragma("journal_mode = WAL"); // Recommended for better performance
  database.pragma("foreign_keys = ON");  // Enforce foreign key constraints

  database.function("regexp", { deterministic: true }, (regex, text) => {
    if (text === null) return 0;
    return new RegExp(regex).test(String(text)) ? 1 : 0;
  });
  database.function("currentDate", { deterministic: true }, () => {
    const now = new Date();
    return now.toLocaleDateString('en-CA');
  });
  database.function("currentWeekDay", { deterministic: true }, () => {
    const now = new Date();
    return now.getDay()+'';
  });
  database.function("currentMinutes", { deterministic: true }, () => {
    const now = new Date();
    return (now.getHours() * 60) + now.getMinutes();
  });

  const seedSql = fs.readFileSync("seed.sql", 'utf8');
  database.exec(seedSql);

  groupSQL.addGroup = database.prepare("INSERT INTO groups (name, url, schedule_type) VALUES (?, ?, ?)");
  groupSQL.getGroups = database.prepare("SELECT * FROM groups")
  groupSQL.getGroupByName = database.prepare("SELECT * FROM groups WHERE name = ?");
  groupSQL.setGroupURL = database.prepare("UPDATE groups SET url = ? WHERE name = ?");
  groupSQL.setScheduleType = database.prepare("UPDATE groups SET schedule_type = ? WHERE name = ?"); 
  groupSQL.deleteGroup = database.prepare("DELETE FROM groups WHERE name = ?");

  scheduleSQL.addSchedule = database.prepare("INSERT INTO SCHEDULES (url, group_id, schedule_type, day, time_type, time_start, duration, interval, interval_end) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
  scheduleSQL.getSchedules = database.prepare("SELECT * FROM schedules WHERE group_id = ?");
  // scheduleSQL.getCurrentSchedules = db.prepare(
  //   "SELECT *, minutes_since_start(schedule_type, day, time_type, time_start, duration, interval, interval_end) AS sinceStart "+
  //   "FROM schedules WHERE group_id = ? AND sinceStart != -1 "+
  //   "ORDER BY "+
  //   "sinceStart ASC, "+
  //   "CASE time_type WHEN 'fixed' THEN 1 ELSE 2 END ASC, "+
  //   "CASE schedule_type WHEN 'date' THEN 1 WHEN 'weekly' THEN 2 ELSE 3 END ASC" 
  // ); 
  scheduleSQL.getCurrentSchedules = database.prepare(
    `
    WITH todaysSchedules AS (
      SELECT *, 
        CASE
          WHEN 
            time_type = 'fixed' 
            AND currentMinutes() BETWEEN time_start - 1 
            AND currentMinutes() + duration 
              THEN currentMinutes() - time_start
          WHEN 
            time_type = 'interval' 
            AND (currentMinutes() BETWEEN time_start AND interval_end) 
            AND (currentMinutes() - time_start) % interval < duration 
              THEN (currentMinutes() - time_start) % interval
          ELSE -1
        END AS sinceStart
      FROM schedules
      WHERE group_id = ? AND (
        CASE schedule_type
          WHEN 'daily' THEN 1
          WHEN 'weekly' THEN day = currentWeekDay()
          WHEN 'date' THEN day = currentDate()
          ELSE 0
        END
      )
    )
    SELECT * FROM todaysSchedules
    WHERE sinceStart != -1
    ORDER BY
      sinceStart ASC,
      CASE time_type WHEN 'fixed' THEN 1 ELSE 2 END ASC, 
      CASE schedule_type WHEN 'date' THEN 1 WHEN 'weekly' THEN 2 ELSE 3 END ASC
    `
  );
  // groupSQL.addGroup.run('x','url','schedule')
  // scheduleSQL.addSchedule.run('/a',1,'date','2026-12-31','fixed',630,120,null,null);
  // scheduleSQL.addSchedule.run('/a2',1,'date','2026-12-31','fixed',700,120,null,null);
  // scheduleSQL.addSchedule.run('/a3',1,'date','2026-12-30','fixed',630,120,null,null);
  // scheduleSQL.addSchedule.run('/b',1,'weekly','4','interval',630,30,60,1000);
  // scheduleSQL.addSchedule.run('/b2',1,'weekly','4','interval',600,30,60,1000);
  
  //console.log(scheduleSQL.getCurrentSchedules.all( 1))
  //console.log("\n\n\nALL\n", scheduleSQL.getSchedules.all(1))
}

export const addGroup = (name, url = "/default", schedule_type = "fixed") => tryCatch(() => groupSQL.addGroup.run(name, url, schedule_type))[0] !== undefined;
export const getGroups = () => tryCatch(() => {
  const groups = groupSQL.getGroups.all();
  return Object.fromEntries(groups.map(({ name, url, schedule_type }) => [name, { url, schedule_type }]))
})[0] ?? [];
export const getGroupByName = (name) => tryCatch(() => groupSQL.getGroupByName.get(name))[0];
export const groupExists = (name) => getGroupByName(name) !== undefined;
export const setGroupURL = (name, newURL) => tryCatch(() => 
  groupSQL.setGroupURL.run(['', "default"].includes(newURL) ? "/default" : newURL, name))[1] === undefined;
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
    return group?.url ?? defaultUrl;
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