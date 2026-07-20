import { Router } from "express";
import * as parentController from "../controllers/parent.controller.js";
import { auth, role, MANAGER } from "../middlewares/auth.middleware.js";
import { wrap } from "../utils/asyncWrapper.js";

const router = Router();

router.get("/", auth, role(...MANAGER), wrap(parentController.getAll));
router.post("/", auth, role(...MANAGER), wrap(parentController.create));
router.patch("/:id", auth, role(...MANAGER), wrap(parentController.update));
router.delete("/:id", auth, role(...MANAGER), wrap(parentController.remove));
router.get("/:id/children", auth, wrap(parentController.getChildren));

export default router;
