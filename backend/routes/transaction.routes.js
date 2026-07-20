import { Router } from "express";
import * as transactionController from "../controllers/transaction.controller.js";
import { auth, role } from "../middlewares/auth.middleware.js";
import { wrap } from "../utils/asyncWrapper.js";

const router = Router();

router.post("/deposit", auth, role("admin_tabungan", "super_admin"), wrap(transactionController.deposit));
router.post("/withdraw", auth, role("parent", "super_admin"), wrap(transactionController.withdraw));

export default router;
