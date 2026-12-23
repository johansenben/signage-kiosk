const express = require("express");
const path = require('path');

const PORT = 5001;
const defaultUrl = "/default";


let deviceGroups = {}
const getGroups = () => deviceGroups;
const groupExists = (group) => deviceGroups[group] !== undefined;
const getGroupURL = (group) => deviceGroups[group];
const setGroupUrl = (group, url) => deviceGroups[group] = url;
const deleteGroup = (group) => delete deviceGroups[group];

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.get("/groups/add/:group", (req, res) => {
  const group = req.params?.group;
  if (!group || groupExists(group))
    return res.status(400).send("Can't add group");
  setGroupUrl(group, defaultUrl);
  return res.status(201).send("Group created");
});

app.post("/groups/add", (req, res) => {
  const group = req.body?.group;
  if (!group || groupExists(group))
    return res.status(400).send("Can't add group");
  setGroupUrl(group, defaultUrl);
  res.redirect("/manage/groups");
});
app.post("/groups/delete/:group", (req, res) => {
  const group = req.params?.group;
  deleteGroup(group);
  res.redirect("/manage/groups");
});
app.get("/manage/groups", (req, res) => {
  res.render("groupManager", {
    groups: getGroups()
  });
});

app.get("/url/:group", (req, res) => {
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
    if (getGroupURL(group).startsWith("/sites/"))
      return res.status(400).send("Illeagal recursive alias");
  }
  return res.json({ url: getGroupURL(group) });
});

app.post("/url/:group", (req, res) => {
  const group = req.params?.group;
  if (!groupExists(group))
    return res.status(404).send("Group not found");
  let url = req.body?.url;
  if (!url || url === "default")
    url = defaultUrl;
  setGroupUrl(group, url);
  res.status(200).redirect("/control/" + group);
});
app.get("/control/:group", (req, res) => {
  const group = req.params?.group;
  if (!groupExists(group))
    return res.status(404).send("Group not found");
  res.render("control", {
    group
  });
});





app.get("/default", (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'default.html'));
});
app.get("/sites/:group", (req, res) => {
  const group = req.params?.group;
  if (!groupExists(group))
    return res.status(404).send("Group not found");
  res.render("display", {
    apiUrl: "/url/" + group
  });
});


app.listen(PORT, (err) => {
  if (err)
    return console.error(err);
  console.log(`App running on port ${PORT}`);
});