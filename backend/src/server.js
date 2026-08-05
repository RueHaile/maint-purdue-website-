import express from 'express';
import { config } from "dotenv";
import cron from 'node-cron';
import { prisma, connectDB, disconnectDB } from './config/db.js';
import { sendDailyDigests } from './utils/discordNotifier.js';
import cors from "cors";

import dashboardAPI from './routes/dashboardAPI.js';
import equipmentAPI from './routes/equipmentAPI.js';
import configApi from './routes/configAPI.js';
import addConfigAPI from './routes/addConfigAPI.js';
import addMaintenanceLogAPI from './routes/addLogAPI.js';
import addLog from './routes/addLog.js';
import addConfig from './routes/addConfig.js';
import addLab from './routes/addLab.js';
import addEquipment from './routes/addEquipment.js';
import addIncidentReport from './routes/addIncidentReport.js';
import usersAPI from './routes/usersAPI.js';
import adminsAPI from './routes/adminsAPI.js';
import peerMentorApplications from './routes/peerMentorApplications.js';
import scheduledTaskAPI from './routes/scheduledTaskAPI.js';
import logAPI from './routes/logAPI.js';
import incidentReportAPI from './routes/incidentReportAPI.js';
import exportAPI from './routes/exportAPI.js';
import qrCodeAPI from './routes/qrCodeAPI.js';
import labAPI from './routes/labAPI.js';
import templateFieldAPI from './routes/templateFieldAPI.js';
import settingsAPI from './routes/settingsAPI.js';

import authRoutes from './routes/authRoutes.js';
import cookieParser from "cookie-parser";

config();
connectDB();

const app = express();

const corsOptions = {
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    credentials: true,
    exposedHeaders: ["X-QR-Target-Url"]
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

//routes
app.use('/auth', authRoutes);
app.use('/api', dashboardAPI);
app.use('/api/equipment', equipmentAPI);
app.use('/api/config', configApi);
app.use('/api/addConfig', addConfigAPI); //used to get the api for the frontend
app.use('/api/addMaintenanceLog', addMaintenanceLogAPI)
app.use('/api/users', usersAPI);
app.use('/api/admins', adminsAPI);
app.use('/api/peer-mentor-applications', peerMentorApplications);
app.use('/api/scheduledTask', scheduledTaskAPI);
app.use('/api/log', logAPI);
app.use('/api/incidentReport', incidentReportAPI);
app.use('/api/export', exportAPI);
app.use('/api/qrcode', qrCodeAPI);
app.use('/api/lab', labAPI);
app.use('/api/template-fields', templateFieldAPI);
app.use('/api/settings', settingsAPI);
app.use('/addConfig', addConfig); //used to add/post config
app.use('/addLog', addLog);
app.use('/addLab', addLab);
app.use('/addEquipment', addEquipment);
app.use('/addIncidentReport', addIncidentReport);

// Daily Discord status digest — 8:00 AM UTC, every day.
cron.schedule('0 8 * * *', () => {
    sendDailyDigests(prisma).catch((err) => console.error('Daily Discord digest failed:', err));
}, { timezone: 'UTC' });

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