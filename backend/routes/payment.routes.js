import { Router } from "express";
import * as paymentController from "../controllers/payment.controller.js";
import { auth, role } from "../middlewares/auth.middleware.js";
import { wrap } from "../utils/asyncWrapper.js";

const router = Router();

router.post("/midtrans/charge", auth, role("parent", "super_admin"), wrap(paymentController.chargeMidtrans));
router.post("/midtrans/webhook", wrap(paymentController.webhookMidtrans));

export default router;
