import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { validateCreateBooking } from "../../middleware/validate.middleware";
import * as c from "./booking.controller";

const router = Router();
router.use(authenticate);
router.post("/", validateCreateBooking, c.create);
router.get("/", c.mine);
router.patch("/:id/cancel", c.cancel);
export default router;