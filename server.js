const express = require("express");
const path = require('path');
const fs = require("fs/promises");
const { adminLoginMiddleware, newFirstAdmin, requireNoUsers, createFirstAdmin, requireNotLoggedIn, loginPage, newAdminIfNoUsers } = require("./auth");
const session = require("express-session");
const db = require("./database");

db.initDB();
// addGroup("b")
//db.deleteGroup("a")
console.log(db.getGroups())
// console.log(getGroupByName("c"))
console.log(db.getGroupURL('x'))

const PUBLIC_PORT = 5001;
const MANAGEMENT_PORT = 5002;


const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));



const managementApp = express();
managementApp.set('view engine', 'ejs');
managementApp.set('views', path.join(__dirname, 'views'));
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
  if (!group || db.groupExists(group))
    return res.status(400).send("Can't add group");
  db.addGroup(group);
  res.redirect("/manage/groups");
});
managementApp.post("/groups/delete/:group", (req, res) => {
  const group = req.params?.group;
  db.deleteGroup(group);
  res.redirect("/manage/groups");
});
managementApp.get("/manage/groups", adminLoginMiddleware, async (req, res) => {
  res.render("groupManager", {
    groups: db.getGroups()
  });
});

app.get("/url/:group", async (req, res) => {
  let group = req.params?.group;
  if (!db.groupExists(group))
    return res.status(404).json('');
  const url = db.getGroupURL(group);
  //alias pointing to another group
  if (url.startsWith("/sites/")) {
    group = url.replace("/sites/", '');
    if (!groupExists(group))
      return res.status(400).send("Invalid group alias");
    //aliases cant point to other aliases; prevents recursive GET requests
    if ((await getGroupURL(group)).startsWith("/sites/"))
      return res.status(400).send("Illeagal recursive alias");
  }
  return res.json({ url: db.getGroupURL(group) });
});

managementApp.post("/url/:group", async (req, res) => {
  const group = req.params?.group;
  if (!db.groupExists(group))
    return res.status(404).send("Group not found");
  let url = req.body?.url;
  if (!url || url === "default")
    url = defaultUrl;
  db.setGroupURL(group, url);
  res.status(200).redirect("/control/" + group);
});
managementApp.get("/control/:group", async (req, res) => {
  const group = req.params?.group;
  if (!db.groupExists(group))
    return res.status(404).send("Group not found");
  res.render("control", {
    group
  });
});





app.get("/default", (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'default.html'));
});
app.get("/sites/:group", async (req, res) => {
  const group = req.params?.group;
  if (!db.groupExists(group))
    return res.status(404).send("Group not found");
  res.render("display", {
    apiUrl: "/url/" + group
  });
});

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