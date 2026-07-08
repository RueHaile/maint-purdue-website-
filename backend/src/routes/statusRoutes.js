import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { updateStatusSchema } from "../validators/statusValidators.js";
import { updateEquipmentStatus } from "../controllers/statusController.js";

const router = Router();

router.use(authMiddleware);

router.post(
    "/:equipmentId/status",
    requireRole("ADMIN", "PEER_MENTOR"),
    validateRequest(updateStatusSchema),
    updateEquipmentStatus
);

export default router;
