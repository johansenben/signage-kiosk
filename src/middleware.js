import { groupExists } from "./database.js";

export const groupParamRequired = (req, res, next) => {
  const group = req.params?.group;
  if (!groupExists(group))
    return res.status(404).send("Group not found");
  next();
}