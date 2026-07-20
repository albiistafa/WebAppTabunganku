import express from "express";
import cors from "cors";
import "dotenv/config";
import routes from "./routes/index.js";
import { errorHandler } from "./middlewares/error.middleware.js";

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json());

// Mount API routes
app.use("/", routes);

// Centralized error handler
app.use(errorHandler);

const port = process.env.PORT || 8000;
app.listen(port, () => console.log(`Tabunganku API on http://localhost:${port}`));

export default app;
