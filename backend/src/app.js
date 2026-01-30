import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes.js";
import plannerRoutes from "./routes/planner.routes.js";
import subjectRoutes from "./routes/subject.routes.js";
import progressRoutes from "./routes/progress.routes.js";
import analyticsRoutes from "./routes/analytics.routes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/planner", plannerRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/analytics", analyticsRoutes);

export default app;
