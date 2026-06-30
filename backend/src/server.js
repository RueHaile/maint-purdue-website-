import express from 'express';
import { config } from "dotenv";
import { connectDB, disconnectDB } from './config/db.js';
import cors from "cors";
import cookieParser from "cookie-parser";

import dashboardAPI from './routes/dashboardAPI.js';
import equipmentAPI from './routes/equipmentAPI.js';
import authRoutes from './routes/authRoutes.js';
import discordRoutes from './routes/discordroute.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

config();
connectDB();

const app = express();

const corsOptions = {
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    credentials: true
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

//routes
app.use('/api/auth', authRoutes);
app.use('/api/discord', discordRoutes);
app.use('/api', dashboardAPI);
app.use('/api/equipment', equipmentAPI);

app.use(notFound);
app.use(errorHandler);

const PORT = 3000;
const server = app.listen(PORT, () => {
    console.log(`Server running on Port ${PORT}`);
});

process.on("unhandledRejection", (err) => {
    console.error("Unhandled Rejection:", err);
    server.close(async () => {
        await disconnectDB();
        process.exit(1);
    });
});

process.on("uncaughtException", async (err) => {
    console.error("Uncaught Exception:", err);
    await disconnectDB();
    process.exit(1);
});

process.on("SIGTERM", async () => {
    console.log("SIGTERM received, shutting down gracefully");
    server.close(async () => {
        await disconnectDB();
        process.exit(0);
    });
});