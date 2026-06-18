import express from 'express';
import { config } from "dotenv";
import { connectDB, disconnectDB } from './config/db.js';
import cors from "cors";
import { PrismaClient } from '@prisma/client';

config();
connectDB();

const prisma = new PrismaClient();
const app = express();

const corsOptions = {
    origin: ["http://localhost:5173"]
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

async function getLabData() {
    const labs = await prisma.lab.findMany({
        select: {
            id: true,
            name: true,
        },
    });
    return labs.map(lab => ({
        id: lab.id,
        name: lab.name
    }));
}

async function getEquipmentData() {
    const equipment = await prisma.equipment.findMany({
        select: {
            equipmentName: true,
            operationStatus: true,
        },
    });

    return equipment.map(item => ({
        name: item.equipmentName,
        status: item.operationStatus
    }));
}

app.get('/api', async (req, res) => {
    try {
        const [labData, equipmentList] = await Promise.all([
            getLabData(),
            getEquipmentData()
        ]);

        return res.status(200).json({
            labs: labData,
            equipment: equipmentList
        });
    } catch (error) {
        console.error('Error in /api route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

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