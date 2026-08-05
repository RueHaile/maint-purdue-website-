import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();
const prisma = new PrismaClient();

router.get('/:labId', authMiddleware, async (req, res) => {
    try {
        const { labId } = req.params;

        const lab = await prisma.lab.findUnique({
            where: { id: labId },
            select: {
                id: true,
                name: true,
                labOwner: true,
                labOwnerDiscordUserId: true,
                discordPeerMentorWebhookUrl: true,
                discordMaintenanceWebhookUrl: true,
                userDefinedDataFields: true,
            },
        });

        if (!lab) {
            return res.status(404).json({ error: 'Lab not found' });
        }

        return res.status(200).json(lab);
    } catch (error) {
        console.error('Error fetching lab details:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.patch('/:labId', authMiddleware, requireRole('ADMIN'), async (req, res) => {
    try {
        const { labId } = req.params;
        const {
            name, labOwner, labOwnerDiscordUserId,
            discordPeerMentorWebhookUrl, discordMaintenanceWebhookUrl, userDefinedDataFields,
        } = req.body;

        const lab = await prisma.lab.update({
            where: { id: labId },
            data: {
                ...(name !== undefined && { name }),
                ...(labOwner !== undefined && { labOwner: labOwner || null }),
                ...(labOwnerDiscordUserId !== undefined && { labOwnerDiscordUserId: labOwnerDiscordUserId || null }),
                ...(discordPeerMentorWebhookUrl !== undefined && { discordPeerMentorWebhookUrl: discordPeerMentorWebhookUrl || null }),
                ...(discordMaintenanceWebhookUrl !== undefined && { discordMaintenanceWebhookUrl: discordMaintenanceWebhookUrl || null }),
                ...(userDefinedDataFields !== undefined && { userDefinedDataFields }),
            },
        });

        return res.status(200).json({ lab });
    } catch (error) {
        console.error('Error updating lab:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
