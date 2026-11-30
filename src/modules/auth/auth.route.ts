import { Router } from "express";
import { validateSignup, validateLogin } from "../../middleware/validate.middleware";
import * as c from "./auth.controller";

const router = Router();
router.post("/signup", validateSignup, c.signup);
router.post("/login", validateLogin, c.login);
export default router;