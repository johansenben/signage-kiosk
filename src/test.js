import Database from 'better-sqlite3';
import fs from 'node:fs';
import { addGroup, deleteGroup, getGroupByName, getGroups, groupSQL, initDB, setGroupURL, getGroupURL, setScheduleType } from './database.js';
import { describe, test, expect, jest } from "@jest/globals";

const db = new Database("data/database-test.db");
initDB(db);

const testDataSeed = fs.readFileSync("testDB.sql", 'utf8');
db.exec(testDataSeed);

db.function("currentDate", { deterministic: true }, () => "2026-01-02"); //always Jan 2, 2026 in tests
db.function("currentWeekDay", { deterministic: true }, () => '1'); //always monday in tests
db.function("currentMinutes", { deterministic: true }, () => 600); //all ways 10:00AM in tests

describe("Groups", () => {
  test("Add/get/delete group without try/catch", () => {
    groupSQL.addGroup.run("test-group-1", "url", "fixed");
    let group = groupSQL.getGroupByName.get("test-group-1");
    expect(group?.name).toBe("test-group-1");

    groupSQL.deleteGroup.run("test-group-1");
    group = groupSQL.getGroupByName.get("test-group-1");
    expect(group).toBe(undefined);
  });
  test("Add/get/delete group with try/catch wrapper", () => {
    addGroup("test-group-2");
    let group = getGroupByName("test-group-2");
    expect(group?.name).toBe("test-group-2");

    deleteGroup("test-group-2");
    group = getGroupByName("test-group-2");
    expect(group?.name).toBe(undefined);
  });
  test("GetGroups gets recently added group", () => {
    const groupCount = Object.keys(getGroups()).length;
    addGroup("test-group-3");
    expect(Object.keys(getGroups()).length).toBe(groupCount + 1);
  });

  test("Set/get url (fixed)", () => {
    setGroupURL("test-group-3", "test");
    expect(getGroupURL("test-group-3")).toBe("test");

    setGroupURL("test-group-3", "");
    expect(getGroupURL("test-group-3")).toBe("/default");

    setGroupURL("test-group-3", "default");
    expect(getGroupURL("test-group-3")).toBe("/default");
  });

  test("Set/get schedule type", () => {
    setScheduleType("test-group-3", "schedule");
    expect(getGroupByName("test-group-3").schedule_type).toBe("schedule");
  });
});

describe("Schedules", () => {

});