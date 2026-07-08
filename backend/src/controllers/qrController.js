import QRCode from "qrcode";
import archiver from "archiver";
import { prisma } from "../config/db.js";

function slugify(name) {
    return name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
}

function buildEquipmentUrl(equipmentId) {
    const base = process.env.FRONTEND_BASE_URL;
    if (!base) return null;
    return `${base.replace(/\/$/, "")}/equipment/${equipmentId}`;
}

export const getEquipmentQr = async (req, res) => {
    const { equipmentId } = req.params;

    try {
        const equipment = await prisma.equipment.findUnique({ where: { id: equipmentId } });
        if (!equipment) {
            return res.status(404).json({ error: "Equipment not found" });
        }

        const url = buildEquipmentUrl(equipment.id);
        if (!url) {
            return res.status(500).json({ error: "FRONTEND_BASE_URL is not configured" });
        }

        const buffer = await QRCode.toBuffer(url, { type: "png", width: 300 });
        const filename = `${slugify(equipment.equipmentName)}-${equipment.id.slice(0, 8)}.png`;

        res.setHeader("Content-Type", "image/png");
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
        return res.status(200).send(buffer);
    } catch (error) {
        console.error("Error generating QR code:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

export const getAllEquipmentQrZip = async (req, res) => {
    try {
        const base = process.env.FRONTEND_BASE_URL;
        if (!base) {
            return res.status(500).json({ error: "FRONTEND_BASE_URL is not configured" });
        }

        const equipmentList = await prisma.equipment.findMany({
            select: { id: true, equipmentName: true },
        });

        res.setHeader("Content-Type", "application/zip");
        res.setHeader("Content-Disposition", 'attachment; filename="equipment-qr-codes.zip"');

        const archive = archiver("zip");
        archive.on("error", (err) => {
            console.error("Archive error:", err);
            if (!res.headersSent) {
                res.status(500).end();
            }
        });
        archive.pipe(res);

        for (const equipment of equipmentList) {
            const url = buildEquipmentUrl(equipment.id);
            const buffer = await QRCode.toBuffer(url, { type: "png", width: 300 });
            const filename = `${slugify(equipment.equipmentName)}-${equipment.id.slice(0, 8)}.png`;
            archive.append(buffer, { name: filename });
        }

        await archive.finalize();
    } catch (error) {
        console.error("Error generating QR zip:", error);
        if (!res.headersSent) {
            res.status(500).json({ error: "Internal Server Error" });
        }
    }
};
