import { Router } from "express";
import * as savingsAccountController from "../controllers/savingsAccount.controller.js";
import { auth } from "../middlewares/auth.middleware.js";
import { wrap } from "../utils/asyncWrapper.js";

const router = Router();

router.get("/:studentId", auth, wrap(savingsAccountController.getAccount));
router.get("/:studentId/transactions", auth, wrap(savingsAccountController.getAccountTransactions));

export default router;
