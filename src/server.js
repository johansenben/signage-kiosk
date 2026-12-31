import express from "express";
import { adminLoginMiddleware, newFirstAdmin, requireNoUsers, createFirstAdmin, requireNotLoggedIn, loginPage, newAdminIfNoUsers } from "./auth.js";
import session from "express-session";
import { initDB, defaultUrl, addGroup, groupExists, deleteGroup, getGroups, getGroupURL, setGroupURL, getGroupByName, getAllSchedules, setScheduleType } from "./database.js";
import publicRouter from "./publicRouter.js"
import { groupParamRequired } from "./middleware.js";
initDB();

const PUBLIC_PORT = 5001;
const MANAGEMENT_PORT = 5002;

const app = express();
app.set("view engine", "ejs");
app.set("views", "views");
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const managementApp = express();
managementApp.set('view engine', 'ejs');
managementApp.set('views', 'views');
managementApp.use(express.json());
managementApp.use(express.urlencoded({ extended: true }));
managementApp.use(
  session({
    secret: process.env.SESSION_SECRET || "secret", 
    resave: false,                              
    saveUninitialized: false,                   
    cookie: {
      maxAge: 1000 * 60 * 60,                   
      httpOnly: true,                           
      secure: false                       
    }
  })
);

managementApp.post("/groups/add", async (req, res) => {
  const group = req.body?.group;
  if (!group || groupExists(group))
    return res.status(400).send("Can't add group");
  addGroup(group);
  res.redirect("/manage/groups");
});
managementApp.post("/groups/delete/:group", (req, res) => {
  const group = req.params?.group;
  deleteGroup(group);
  res.redirect("/manage/groups");
});
managementApp.get("/manage/groups", adminLoginMiddleware, async (req, res) => {
  res.render("groupManager", {
    groups: getGroups()
  });
});

app.get("/url/:group", async (req, res) => {
  let group = req.params?.group;
  if (!groupExists(group))
    return res.status(404).json('');
  const url = getGroupURL(group);
  //alias pointing to another group
  if (url.startsWith("/sites/")) {
    group = url.replace("/sites/", '');
    if (!groupExists(group))
      return res.status(400).send("Invalid group alias");
    //aliases cant point to other aliases; prevents recursive GET requests
    if ((await getGroupURL(group)).startsWith("/sites/"))
      return res.status(400).send("Illeagal recursive alias");
  }
  return res.json({ url: getGroupURL(group) });
});

managementApp.post("/url/:group", async (req, res) => {
  const group = req.params?.group;
  if (!groupExists(group))
    return res.status(404).send("Group not found");
  let url = req.body?.url;
  if (!url || url === "default")
    url = defaultUrl;
  setGroupURL(group, url);
  res.status(200).redirect("/control/" + group);
});
managementApp.get("/control/:group", groupParamRequired, async (req, res) => {
  const group = req.params?.group;
  res.render("control", {
    group: getGroupByName(group),
    schedule: getAllSchedules(group)
  });
});
managementApp.post("/schedule-type/:group/:type", (req, res) => {
  const { group, type } = req.params;
  if (!group || !type || !groupExists(group) || !["fixed", "schedule"].includes(type))
    return res.status(404).send("couldn't set group schedule type");
  setScheduleType(group, type);
  res.redirect("/control/" + group);
});

app.use(publicRouter);

managementApp.get("/new-first-admin", requireNoUsers, newFirstAdmin);
managementApp.post("/create-first-admin", requireNoUsers, createFirstAdmin);
managementApp.get("/login", newAdminIfNoUsers, requireNotLoggedIn, loginPage);

app.listen(PUBLIC_PORT, (err) => {
  if (err)
    return console.error(err);
  console.log(`App running on port ${PUBLIC_PORT}`);
});
managementApp.listen(MANAGEMENT_PORT, (err) => {
  if (err)
    return console.error(err);
  console.log(`Management app running on port ${MANAGEMENT_PORT}`);
});