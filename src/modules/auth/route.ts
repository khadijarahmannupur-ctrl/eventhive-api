import { Router } from "express";
// import { validateBody } from "../../middleware/validate.middleware";
// import { loginSchema, signupSchema } from "./auth.schema";
import * as c from "../auth/controller";

const router = Router();
router.post("/signup", c.signup);
router.post("/login", c.login);
export default router;