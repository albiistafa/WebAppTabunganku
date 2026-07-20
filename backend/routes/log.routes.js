import { Router } from "express";
import * as logController from "../controllers/log.controller.js";
import { auth, role } from "../middlewares/auth.middleware.js";
import { wrap } from "../utils/asyncWrapper.js";

const router = Router();

router.get("/", auth, role("super_admin"), wrap(logController.getLogs));

export default router;
