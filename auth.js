//const fs = require("fs/promises")
import fs from "fs/promises";

export const hashPassword = (password) => password;
export const getUsers = async () => {
  try {
    const content = await fs.readFile("data/users.json", 'utf8');
    return JSON.parse(content);
  } catch (error) {
    return {};
  }
}
export const createUser = async (username, password, isAdmin) => {
  let users = await getUsers();
  if (users[username])
    return "User already exists";
  users[username] = { password: hashPassword(password), isAdmin };
  try {
    await fs.writeFile('data/users.json', JSON.stringify(users, null, 2), 'utf8');
  } catch (err) {
    return "Failed to create user";
  }
  return undefined;
}

export const requireLoggedIn = (req, res, next) => {
  next(); //todo
}
export const requireNotLoggedIn = (req, res, next) => {
  next(); //todo
}
export const requireAdminLoggedIn = (req, res, next) => {
  next(); //todo
}
export const requireNoUsers = async (req, res, next) => {
  if (Object.keys(await getUsers()).length === 0)
    return next();
  res.redirect("/login")
}
export const newAdminIfNoUsers = async (req, res, next) => {
  if (Object.keys(await getUsers()).length === 0)
    return res.redirect("/new-first-admin");
  next();
}

//get
export const newFirstAdmin = (req, res) => {
  res.render("new-first-admin", {

  });
}
//post
export const createFirstAdmin = async (req, res) => {
  const { username, password, confirmPassword } = req.body;
  if (password !== confirmPassword) 
    return res.status(400).send("Passwords don't match");
  const error = await createUser(username, password, true);
  if (!error)
    return res.redirect("/login");
  res.render("new-first-admin", {
    error
  });
}
export const loginPage = (req, res) => {
  res.render("login", {

  });
}

export const loginMiddleware = [ newAdminIfNoUsers, requireLoggedIn ]
export const adminLoginMiddleware = [ newAdminIfNoUsers, requireAdminLoggedIn ]

// module.exports = {
//   loginMiddleware,
//   adminLoginMiddleware,
//   newFirstAdmin,
//   createFirstAdmin,
//   requireNoUsers,
//   requireNotLoggedIn,
//   loginPage,
//   newAdminIfNoUsers
// }