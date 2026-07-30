import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authMiddleware);

const applicationSelect = {
    id: true,
    status: true,
    createdAt: true,
    reviewedAt: true,
    applicant: { select: { id: true, email: true, fullName: true, studentId: true } },
    lab: { select: { id: true, name: true } },
    reviewingAdmin: { select: { id: true, email: true, fullName: true } },
};

// Any authenticated STUDENT can apply; one pending application at a time.
router.post('/', async (req, res) => {
    try {
        if (req.user.role !== 'STUDENT') {
            return res.status(400).json({ error: 'Only student accounts can apply to become a peer mentor' });
        }

        const { labId, reviewingAdminId } = req.body;
        if (!labId || !reviewingAdminId) {
            return res.status(400).json({ error: 'labId and reviewingAdminId are required' });
        }

        const [lab, admin, existingPending] = await Promise.all([
            prisma.lab.findUnique({ where: { id: labId } }),
            prisma.user.findUnique({ where: { id: reviewingAdminId } }),
            prisma.peerMentorApplication.findFirst({
                where: { applicantId: req.user.id, status: 'PENDING' },
            }),
        ]);

        if (!lab) {
            return res.status(400).json({ error: 'Selected lab does not exist' });
        }
        if (!admin || admin.role !== 'ADMIN') {
            return res.status(400).json({ error: 'Selected admin is not valid' });
        }
        if (existingPending) {
            return res.status(400).json({ error: 'You already have a pending application' });
        }

        const application = await prisma.peerMentorApplication.create({
            data: {
                applicantId: req.user.id,
                labId,
                reviewingAdminId,
            },
            select: applicationSelect,
        });

        return res.status(201).json({ application });
    } catch (error) {
        console.error('Error in POST /api/peer-mentor-applications route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

// The current user's own most recent application, so the frontend can show its status.
router.get('/me', async (req, res) => {
    try {
        const application = await prisma.peerMentorApplication.findFirst({
            where: { applicantId: req.user.id },
            orderBy: { createdAt: 'desc' },
            select: applicationSelect,
        });

        return res.status(200).json({ application });
    } catch (error) {
        console.error('Error in GET /api/peer-mentor-applications/me route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.get('/', requireRole('ADMIN'), async (req, res) => {
    try {
        const applications = await prisma.peerMentorApplication.findMany({
            orderBy: { createdAt: 'desc' },
            select: applicationSelect,
        });

        return res.status(200).json({ applications });
    } catch (error) {
        console.error('Error in GET /api/peer-mentor-applications route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.patch('/:id', requireRole('ADMIN'), async (req, res) => {
    try {
        const { id } = req.params;
        const { decision } = req.body;

        if (!['APPROVED', 'DENIED'].includes(decision)) {
            return res.status(400).json({ error: 'decision must be APPROVED or DENIED' });
        }

        const application = await prisma.peerMentorApplication.findUnique({ where: { id } });
        if (!application) {
            return res.status(404).json({ error: 'Application not found' });
        }
        if (application.status !== 'PENDING') {
            return res.status(400).json({ error: 'Application has already been reviewed' });
        }

        const updated = await prisma.$transaction(async (tx) => {
            const updatedApplication = await tx.peerMentorApplication.update({
                where: { id },
                data: { status: decision, reviewedAt: new Date() },
                select: applicationSelect,
            });

            if (decision === 'APPROVED') {
                await tx.user.update({
                    where: { id: application.applicantId },
                    data: { role: 'PEER_MENTOR' },
                });
            }

            return updatedApplication;
        });

        return res.status(200).json({ application: updated });
    } catch (error) {
        console.error('Error in PATCH /api/peer-mentor-applications/:id route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
