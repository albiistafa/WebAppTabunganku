import { Router } from "express";
import * as authController from "../controllers/auth.controller.js";
import { auth } from "../middlewares/auth.middleware.js";
import { wrap } from "../utils/asyncWrapper.js";

const router = Router();

router.post("/login", wrap(authController.login));
router.post("/logout", authController.logout);
router.get("/me", auth, wrap(authController.getMe));

export default router;
