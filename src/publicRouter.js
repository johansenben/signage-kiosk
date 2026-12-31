import { Router } from "express";
import { groupParamRequired } from "./middleware.js";
import { groupExists, getGroupURL } from "./database.js";

const router = Router();

router.get("/default", (req, res) => {
  res.render("default", {});
});
router.get("/sites/:group", groupParamRequired, async (req, res) => {
  const group = req.params?.group;
  res.render("display", {
    apiUrl: "/url/" + group
  });
});
router.get("/url/:group", async (req, res) => {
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
export default router;