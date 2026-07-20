import { Router } from "express";
import * as userController from "../controllers/user.controller.js";
import { auth, role } from "../middlewares/auth.middleware.js";
import { wrap } from "../utils/asyncWrapper.js";

const router = Router();

router.get("/", auth, role("super_admin"), wrap(userController.getAll));
router.post("/", auth, role("super_admin"), wrap(userController.create));
router.patch("/:id", auth, role("super_admin"), wrap(userController.update));
router.delete("/:id", auth, role("super_admin"), wrap(userController.remove));

export default router;
