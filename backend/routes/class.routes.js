import { Router } from "express";
import * as classController from "../controllers/class.controller.js";
import { auth, role, MANAGER } from "../middlewares/auth.middleware.js";
import { wrap } from "../utils/asyncWrapper.js";

const router = Router();

router.get("/", auth, wrap(classController.getAll));
router.post("/", auth, role(...MANAGER), wrap(classController.create));
router.patch("/:id", auth, role(...MANAGER), wrap(classController.update));
router.delete("/:id", auth, role(...MANAGER), wrap(classController.remove));

export default router;
