import { Router } from "express";
import { getGroups, deleteGroup, groupExists, addGroup, defaultUrl, setGroupURL, getGroupByName, getAllSchedules, setScheduleType } from "./database.js";
import { adminLoginMiddleware } from "./auth.js";
import { groupParamRequired } from "./middleware.js";
const router = Router();

router.post("/groups/add", async (req, res) => {
  const group = req.body?.group;
  if (!group || groupExists(group))
    return res.status(400).send("Can't add group");
  addGroup(group);
  res.redirect("/groups/manage");
});
router.post("/groups/delete/:group", (req, res) => {
  const group = req.params?.group;
  deleteGroup(group);
  res.redirect("/manage/groups");
});
router.get("/groups/manage", adminLoginMiddleware, async (req, res) => {
  res.render("groupManager", {
    groups: getGroups()
  });
});
router.post("/url/:group", async (req, res) => {
  const group = req.params?.group;
  if (!groupExists(group))
    return res.status(404).send("Group not found");
  let url = req.body?.url;
  if (!url || url === "default")
    url = defaultUrl;
  setGroupURL(group, url);
  res.status(200).redirect("/control/" + group);
});
router.get("/control/:group", groupParamRequired, async (req, res) => {
  const group = req.params?.group;
  res.render("control", {
    group: getGroupByName(group),
    schedule: getAllSchedules(group)
  });
});
router.post("/schedule-type/:group/:type", (req, res) => {
  const { group, type } = req.params;
  if (!group || !type || !groupExists(group) || !["fixed", "schedule"].includes(type))
    return res.status(404).send("couldn't set group schedule type");
  setScheduleType(group, type);
  res.redirect("/control/" + group);
});

export default router;