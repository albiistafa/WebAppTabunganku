import { Router } from "express";
import * as levelController from "../controllers/educationLevel.controller.js";
import { auth, role, MANAGER } from "../middlewares/auth.middleware.js";
import { wrap } from "../utils/asyncWrapper.js";

const router = Router();

router.get("/", auth, wrap(levelController.getAll));
router.post("/", auth, role(...MANAGER), wrap(levelController.create));
router.patch("/:id", auth, role(...MANAGER), wrap(levelController.update));
router.delete("/:id", auth, role(...MANAGER), wrap(levelController.remove));

export default router;
