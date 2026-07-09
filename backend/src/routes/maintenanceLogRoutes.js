import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { createMaintenanceLogSchema } from "../validators/maintenanceLogValidators.js";
import { createMaintenanceLog } from "../controllers/maintenanceLogController.js";

const router = Router();

router.use(authMiddleware);

router.post(
    "/:equipmentId/maintenance-logs",
    requireRole("ADMIN", "PEER_MENTOR"),
    validateRequest(createMaintenanceLogSchema),
    createMaintenanceLog
);

export default router;
