const express = require("express");
const path = require('path');


const PORT = 5001;
let currentUrl = 'default';

let devices = {
  local: "localhost"
}
let thisDevice = "local";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));


app.get("/default", (req, res) => {
  res.json("test");
});
app.get("/display", (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'display.html'));
});
app.get("/url", (req, res) => {
  res.json({ url: currentUrl });
});

app.get("/control", (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'control.html'));
});

app.post("/set-url", (req, res) => {
  const url = req.body.url;
  currentUrl = url;
  res.json("success");
});
const setUrlOfDevice = (name, url) => {
  //todo
}
app.post("/set-url/:name", (req, res) => {
  const name = req.params?.name;
  const url = req.body?.url;
  if (!name || !devices[name] || !url)
    return res.json("failure");
  setUrlOfDevice(name, url);
  return res.json("success");
});
app.post("/set-all-urls", (req, res) => {
  const url = req.body?.url;
  if (!url)
    return res.json("failure");
  for (let name of Object.keys(devices)) {
    setUrlOfDevice(name, url);
  }
});

app.listen(PORT, (err) => {
  if (err)
    return console.error(err);
  console.log(`App running on port ${PORT}`);
});