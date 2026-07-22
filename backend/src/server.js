import express from 'express';
import { config } from "dotenv";
import { connectDB, disconnectDB } from './config/db.js';
import cors from "cors";
import cookieParser from "cookie-parser";

import dashboardAPI from './routes/dashboardAPI.js';
// import equipmentAPI from './routes/equipmentAPI.js';
// import authRoutes from './routes/authRoutes.js';
// import discordRoutes from './routes/discordroute.js';
// import maintenanceLogRoutes from './routes/maintenanceLogRoutes.js';
// import incidentReportRoutes from './routes/incidentReportRoutes.js';
// import statusRoutes from './routes/statusRoutes.js';
// import qrRoutes from './routes/qrRoutes.js';
// import ConfigurationRoutes from './routes/addConfigAPI.js';
// import adminRoutes from './routes/adminRoutes.js';
// import userRoutes from './routes/userRoutes.js';
// import addLab from './routes/addLab.js';
// import addEquipment from './routes/addEquipment.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
// import { startCronJobs } from './cron/index.js';

config();
connectDB();
// startCronJobs();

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
// app.use('/api/auth', authRoutes);
// app.use('/api/discord', discordRoutes);
app.use('/api', dashboardAPI);
// app.use('/api/labs', addLab);
// app.use('/api/equipment', addEquipment);
// app.use('/api/equipment', maintenanceLogRoutes);
// app.use('/api/equipment', incidentReportRoutes);
// app.use('/api/equipment', statusRoutes);
// app.use('/api/equipment', qrRoutes);
// app.use('/api/equipment', equipmentAPI);
// app.use('/api/maintenance-configs', ConfigurationRoutes);
// app.use('/api/admin', adminRoutes);
// app.use('/api/users', userRoutes);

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
