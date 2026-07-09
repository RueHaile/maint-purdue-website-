import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { createMaintenanceConfigSchema, updateMaintenanceConfigSchema } from "../validators/maintenanceConfigValidators.js";
import {
    createMaintenanceConfig,
    updateMaintenanceConfig,
    deleteMaintenanceConfig,
} from "../controllers/maintenanceConfigController.js";

const router = Router();

router.use(authMiddleware);
router.use(requireRole("ADMIN"));

router.post("/", validateRequest(createMaintenanceConfigSchema), createMaintenanceConfig);

router.patch("/:configId", validateRequest(updateMaintenanceConfigSchema), updateMaintenanceConfig);

router.delete("/:configId", deleteMaintenanceConfig);

export default router;
