import { Router } from "express";
import * as studentController from "../controllers/student.controller.js";
import { auth, role, MANAGER } from "../middlewares/auth.middleware.js";
import { wrap } from "../utils/asyncWrapper.js";

const router = Router();

router.get("/", auth, wrap(studentController.getAll));
router.get("/lookup", auth, wrap(studentController.lookup));
router.post("/", auth, role(...MANAGER), wrap(studentController.create));
router.patch("/:id", auth, role(...MANAGER), wrap(studentController.update));
router.delete("/:id", auth, role(...MANAGER), wrap(studentController.remove));

router.post("/:id/promote", auth, role(...MANAGER), wrap(studentController.promote));
router.post("/:id/transition-level", auth, role(...MANAGER), wrap(studentController.transitionLevel));
router.post("/:id/transfer-out", auth, role(...MANAGER), wrap(studentController.transferOut));
router.get("/:id/migration-history", auth, role(...MANAGER), wrap(studentController.getMigrationHistory));

export default router;
