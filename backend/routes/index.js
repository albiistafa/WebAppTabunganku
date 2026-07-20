import { Router } from "express";
import authRoutes from "./auth.routes.js";
import educationLevelRoutes from "./educationLevel.routes.js";
import classRoutes from "./class.routes.js";
import studentRoutes from "./student.routes.js";
import parentRoutes from "./parent.routes.js";
import userRoutes from "./user.routes.js";
import savingsAccountRoutes from "./savingsAccount.routes.js";
import transactionRoutes from "./transaction.routes.js";
import paymentRoutes from "./payment.routes.js";
import reportRoutes from "./report.routes.js";
import dashboardRoutes from "./dashboard.routes.js";
import logRoutes from "./log.routes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/education-levels", educationLevelRoutes);
router.use("/classes", classRoutes);
router.use("/students", studentRoutes);
router.use("/parents", parentRoutes);
router.use("/users", userRoutes);
router.use("/savings-accounts", savingsAccountRoutes);
router.use("/transactions", transactionRoutes);
router.use("/payments", paymentRoutes);
router.use("/reports", reportRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/logs", logRoutes);

export default router;
