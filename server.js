const express = require("express");
const path = require('path');
const fs = require("fs/promises")

const PUBLIC_PORT = 5001;
const MANAGEMENT_PORT = 5002;
const defaultUrl = "/default";


let deviceGroups = {}
const getGroups = async () => {
  try {
    const content = await fs.readFile("data/groups.json", 'utf8');
    return JSON.parse(content);
  } catch (error) {console.error(error)
    return {};
  }
}
const groupExists = async (group) => (await getGroups())[group] !== undefined;
const getGroupURL = async (group) => (await getGroups())[group];
const setGroupUrl = async (group, url) => {
  let groups = await getGroups();
  groups[group] = url;
  try {
    await fs.writeFile('data/groups.json', JSON.stringify(groups, null, 2), 'utf8');
  } catch (err) {}
}
const deleteGroup = async (group) => {
  let groups = await getGroups();
  delete groups[group];
  try {
    await fs.writeFile('data/groups.json', JSON.stringify(groups, null, 2), 'utf8');
  } catch (err) {}
};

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

managementApp.post("/groups/add", async (req, res) => {
  const group = req.body?.group;
  if (!group || await groupExists(group))
    return res.status(400).send("Can't add group");
  await setGroupUrl(group, defaultUrl);
  res.redirect("/manage/groups");
});
managementApp.post("/groups/delete/:group", (req, res) => {
  const group = req.params?.group;
  deleteGroup(group);
  res.redirect("/manage/groups");
});
managementApp.get("/manage/groups", async (req, res) => {
  res.render("groupManager", {
    groups: await getGroups()
  });
});

app.get("/url/:group", async (req, res) => {
  let group = req.params?.group;
  if (!(await groupExists(group)))
    return res.status(404).json('');
  const url = await getGroupURL(group);
  //alias pointing to another group
  if (url.startsWith("/sites/")) {
    group = url.replace("/sites/", '');
    if (!(await groupExists(group)))
      return res.status(400).send("Invalid group alias");
    //aliases cant point to other aliases; prevents recursive GET requests
    if ((await getGroupURL(group)).startsWith("/sites/"))
      return res.status(400).send("Illeagal recursive alias");
  }
  return res.json({ url: getGroupURL(group) });
});

managementApp.post("/url/:group", async (req, res) => {
  const group = req.params?.group;
  if (!(await groupExists(group)))
    return res.status(404).send("Group not found");
  let url = req.body?.url;
  if (!url || url === "default")
    url = defaultUrl;
  await setGroupUrl(group, url);
  res.status(200).redirect("/control/" + group);
});
managementApp.get("/control/:group", async (req, res) => {
  const group = req.params?.group;
  if (!(await groupExists(group)))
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
  if (!(await groupExists(group)))
    return res.status(404).send("Group not found");
  res.render("display", {
    apiUrl: "/url/" + group
  });
});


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