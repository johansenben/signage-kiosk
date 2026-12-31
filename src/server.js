import express from "express";
import { newFirstAdmin, requireNoUsers, createFirstAdmin, requireNotLoggedIn, loginPage, newAdminIfNoUsers } from "./auth.js";
import session from "express-session";
import { initDB } from "./database.js";
import publicRouter from "./publicRouter.js";
import groupRouter from "./groupRouter.js";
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

app.use(publicRouter);
managementApp.use(groupRouter);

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