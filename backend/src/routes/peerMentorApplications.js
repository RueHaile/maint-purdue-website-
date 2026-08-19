import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();
const prisma = new PrismaClient();

router.use(authMiddleware);

const VALID_FIELD_TYPES = ['TEXT', 'TEXTAREA', 'NUMBER', 'DATE', 'SELECT'];

const applicationSelect = {
    id: true,
    status: true,
    createdAt: true,
    reviewedAt: true,
    responses: true,
    applicant: { select: { id: true, email: true, fullName: true, studentId: true } },
    lab: { select: { id: true, name: true } },
    reviewingAdmin: { select: { id: true, email: true, fullName: true } },
};

// The admin's own peer mentor application form, so they can build it before
// anyone applies to them.
router.get('/form', requireRole('ADMIN'), async (req, res) => {
    try {
        const fields = await prisma.peerMentorApplicationField.findMany({
            where: { adminId: req.user.id },
            orderBy: { order: 'asc' },
        });

        return res.status(200).json(fields);
    } catch (error) {
        console.error('Error in GET /api/peer-mentor-applications/form route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Replaces the admin's entire form in one shot, same pattern as the
// per-equipment TemplateField editor.
router.put('/form', requireRole('ADMIN'), async (req, res) => {
    try {
        const { fields } = req.body;

        if (!Array.isArray(fields)) {
            return res.status(400).json({ error: 'fields must be an array' });
        }

        for (const field of fields) {
            if (!field.label || !field.label.trim()) {
                return res.status(400).json({ error: 'Every field needs a label' });
            }
            if (field.fieldType && !VALID_FIELD_TYPES.includes(field.fieldType)) {
                return res.status(400).json({ error: `Invalid field type: ${field.fieldType}` });
            }
        }

        const saved = await prisma.$transaction(async (tx) => {
            await tx.peerMentorApplicationField.deleteMany({ where: { adminId: req.user.id } });

            if (fields.length === 0) return [];

            await tx.peerMentorApplicationField.createMany({
                data: fields.map((field, index) => ({
                    adminId: req.user.id,
                    label: field.label.trim(),
                    fieldType: field.fieldType || 'TEXT',
                    required: Boolean(field.required),
                    options: field.fieldType === 'SELECT' ? (field.options || '') : null,
                    order: index,
                })),
            });

            return tx.peerMentorApplicationField.findMany({ where: { adminId: req.user.id }, orderBy: { order: 'asc' } });
        });

        return res.status(200).json(saved);
    } catch (error) {
        console.error('Error in PUT /api/peer-mentor-applications/form route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

// A prospective applicant needs to see the form of the admin they picked,
// before they can fill it out.
router.get('/form/:adminId', async (req, res) => {
    try {
        const { adminId } = req.params;

        const admin = await prisma.user.findUnique({ where: { id: adminId } });
        if (!admin || admin.role !== 'ADMIN') {
            return res.status(404).json({ error: 'Admin not found' });
        }

        const fields = await prisma.peerMentorApplicationField.findMany({
            where: { adminId },
            orderBy: { order: 'asc' },
        });

        return res.status(200).json(fields);
    } catch (error) {
        console.error('Error in GET /api/peer-mentor-applications/form/:adminId route:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Any authenticated STUDENT can apply; one pending application at a time.
// They must fill out whichever admin's form they picked — every field that
// admin marked required needs a non-empty answer.
router.post('/', async (req, res) => {
    try {
        if (req.user.role !== 'STUDENT') {
            return res.status(400).json({ error: 'Only student accounts can apply to become a peer mentor' });
        }

        const { labId, reviewingAdminId, responses } = req.body;
        if (!labId || !reviewingAdminId) {
            return res.status(400).json({ error: 'labId and reviewingAdminId are required' });
        }

        const [lab, admin, existingPending, adminFields] = await Promise.all([
            prisma.lab.findUnique({ where: { id: labId } }),
            prisma.user.findUnique({ where: { id: reviewingAdminId } }),
            prisma.peerMentorApplication.findFirst({
                where: { applicantId: req.user.id, status: 'PENDING' },
            }),
            prisma.peerMentorApplicationField.findMany({ where: { adminId: reviewingAdminId } }),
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

        const submittedResponses = responses && typeof responses === 'object' ? responses : {};
        for (const field of adminFields) {
            if (field.required && !String(submittedResponses[field.id] ?? '').trim()) {
                return res.status(400).json({ error: `"${field.label}" is required` });
            }
        }

        // Snapshot label + fieldType alongside each answer so the admin's
        // review view still reads correctly even if the form is edited later.
        const responseSnapshot = adminFields
            .map((field) => ({
                fieldId: field.id,
                label: field.label,
                fieldType: field.fieldType,
                value: String(submittedResponses[field.id] ?? '').trim(),
            }))
            .filter((r) => r.value !== '');

        const application = await prisma.peerMentorApplication.create({
            data: {
                applicantId: req.user.id,
                labId,
                reviewingAdminId,
                responses: responseSnapshot,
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
