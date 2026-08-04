import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();
const prisma = new PrismaClient();

const VALID_FORM_TYPES = ['TASK', 'LOG', 'INCIDENT'];
const VALID_FIELD_TYPES = ['TEXT', 'TEXTAREA', 'NUMBER', 'DATE', 'SELECT'];

// Anyone authenticated can read a template — the Log/Task forms need
// ADMIN/PEER_MENTOR access anyway, but the Incident form is also reachable by
// students (QR flow), who still need to see what fields to fill in.
router.get('/:equipmentId/:formType', authMiddleware, async (req, res) => {
    try {
        const { equipmentId, formType } = req.params;

        if (!VALID_FORM_TYPES.includes(formType)) {
            return res.status(400).json({ error: 'Invalid form type' });
        }

        const fields = await prisma.templateField.findMany({
            where: { equipmentId, formType },
            orderBy: { order: 'asc' },
        });

        return res.status(200).json(fields);
    } catch (error) {
        console.error('Error fetching template fields:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Replaces the entire field list for this equipment + form type in one shot —
// the Add tab's template editor manages the list as a whole, not one field
// at a time, so a full replace is simpler and avoids drift.
router.put('/:equipmentId/:formType', authMiddleware, requireRole('ADMIN'), async (req, res) => {
    try {
        const { equipmentId, formType } = req.params;
        const { fields } = req.body;

        if (!VALID_FORM_TYPES.includes(formType)) {
            return res.status(400).json({ error: 'Invalid form type' });
        }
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

        const equipment = await prisma.equipment.findUnique({ where: { id: equipmentId } });
        if (!equipment) {
            return res.status(404).json({ error: 'Equipment not found' });
        }

        const saved = await prisma.$transaction(async (tx) => {
            await tx.templateField.deleteMany({ where: { equipmentId, formType } });

            if (fields.length === 0) return [];

            await tx.templateField.createMany({
                data: fields.map((field, index) => ({
                    equipmentId,
                    formType,
                    label: field.label.trim(),
                    fieldType: field.fieldType || 'TEXT',
                    required: Boolean(field.required),
                    options: field.fieldType === 'SELECT' ? (field.options || '') : null,
                    order: index,
                })),
            });

            return tx.templateField.findMany({ where: { equipmentId, formType }, orderBy: { order: 'asc' } });
        });

        return res.status(200).json(saved);
    } catch (error) {
        console.error('Error saving template fields:', error);
        return res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
