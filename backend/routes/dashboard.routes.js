import { Router } from "express";
import * as dashboardController from "../controllers/dashboard.controller.js";
import { auth } from "../middlewares/auth.middleware.js";
import { wrap } from "../utils/asyncWrapper.js";

const router = Router();

router.get("/summary", auth, wrap(dashboardController.getSummary));

export default router;
