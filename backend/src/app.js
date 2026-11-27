import express from "express";
import cors from "cors";
import prisma from "./lib/prisma.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import questionRoutes from "./routes/questionRoutes.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const corsErr = new Error(`Origin ${origin} not allowed by CORS`);
      corsErr.statusCode = 403;
      return callback(corsErr);
    },
  })
);

app.use(express.json());

app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.status(200).json({
      success: true,
      data: { status: "ok", database: "connected" },
    });
  } catch (error) {
    return res.status(503).json({
      success: false,
      message: "Database connection unavailable.",
      data: { status: "degraded", database: "disconnected" },
    });
  }
});

app.use("/api/categories", categoryRoutes);
app.use("/api/questions", questionRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
