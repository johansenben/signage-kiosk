import { Router } from "express";
import { groupParamRequired } from "./middleware.js";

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

export default router;