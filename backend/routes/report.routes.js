import { Router } from "express";
import * as reportController from "../controllers/report.controller.js";
import { auth, role, STAFF } from "../middlewares/auth.middleware.js";
import { wrap } from "../utils/asyncWrapper.js";

const router = Router();

router.get("/savings", auth, role(...STAFF), wrap(reportController.getSavingsReport));

export default router;
