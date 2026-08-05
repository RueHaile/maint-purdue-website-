import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/', authMiddleware, requireRole('ADMIN'), async (req, res) => {
    try {
        const settings = await prisma.appSettings.findUnique({ where: { id: 'global' } });
        return res.status(200).json({ globalStatusWebhookUrl: settings?.globalStatusWebhookUrl || '' });
    } catch (error) {
        console.error('Error fetching settings:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.patch('/', authMiddleware, requireRole('ADMIN'), async (req, res) => {
    try {
        const { globalStatusWebhookUrl } = req.body;

        const settings = await prisma.appSettings.upsert({
            where: { id: 'global' },
            update: { globalStatusWebhookUrl: globalStatusWebhookUrl || null },
            create: { id: 'global', globalStatusWebhookUrl: globalStatusWebhookUrl || null },
        });

        return res.status(200).json({ globalStatusWebhookUrl: settings.globalStatusWebhookUrl || '' });
    } catch (error) {
        console.error('Error updating settings:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
