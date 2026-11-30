import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validateCreateEvent, validateUpdateEvent } from "../../middleware/validate.middleware";
import * as c from "./event.controller";

const router = Router();
router.get("/", c.list);
router.get("/:id", c.getOne);
router.post("/", authenticate, authorize("organizer"), validateCreateEvent, c.create);
router.patch("/:id", authenticate, authorize("organizer"), validateUpdateEvent, c.update);
router.delete("/:id", authenticate, authorize("organizer"), c.remove);
export default router;