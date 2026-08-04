import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import QRCode from 'qrcode';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();
const prisma = new PrismaClient();

// Encodes a link to the equipment's page — the existing hub that already
// links out to "Add Maintenance Log" / "Report Incident". A later change can
// point this at a more specific flow without touching how the QR is generated.
router.get('/:equipmentId', authMiddleware, requireRole('ADMIN', 'PEER_MENTOR'), async (req, res) => {
    try {
        const { equipmentId } = req.params;

        const equipment = await prisma.equipment.findUnique({
            where: { id: equipmentId },
            select: { id: true, name: true },
        });

        if (!equipment) {
            return res.status(404).json({ error: 'Equipment not found' });
        }

        const baseUrl = process.env.FRONTEND_BASE_URL || 'http://localhost:5173';
        const targetUrl = `${baseUrl}/equipment/${equipment.id}`;

        const pngBuffer = await QRCode.toBuffer(targetUrl, {
            type: 'png',
            width: 400,
            margin: 2,
        });

        const safeName = equipment.name.replace(/[^a-z0-9]+/gi, '_');
        res.set('Content-Type', 'image/png');
        res.set('Content-Disposition', `inline; filename="${safeName}-qr.png"`);
        return res.send(pngBuffer);
    } catch (error) {
        console.error('Error generating QR code:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
