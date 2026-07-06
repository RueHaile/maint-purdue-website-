import express from 'express';
import { config } from "dotenv";
import { connectDB, disconnectDB } from './config/db.js';
import cors from "cors";

import dashboardAPI from './routes/dashboardAPI.js';
import equipmentAPI from './routes/equipmentAPI.js';
import addConfigAPI from './routes/addConfigAPI.js';
import addMaintenanceLogAPI from './routes/addLogAPI.js';
import addLog from './routes/addLog.js'; 
import addConfig from './routes/addConfig.js';
import addLab from './routes/addLab.js';
import addEquipment from './routes/addEquipment.js';

config();
connectDB();

const app = express();

const corsOptions = {
    origin: ["http://localhost:5173"]
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

//routes
app.use('/api', dashboardAPI);
app.use('/api/equipment', equipmentAPI);
app.use('/api/addConfig', addConfigAPI); //used to get the api for the frontend
app.use('/api/addMaintenanceLog', addMaintenanceLogAPI)
app.use('/addConfig', addConfig); //used to add/post config
app.use('/addLog', addLog); 
app.use('/addLab', addLab);
app.use('/addEquipment', addEquipment);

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