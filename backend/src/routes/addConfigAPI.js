import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { createConfigurationSchema, updateConfigurationSchema } from "../validators/ConfigurationValidators.js";
import {
    createConfiguration,
    updateConfiguration,
    deleteConfiguration,
} from "../controllers/ConfigurationController.js";

const router = Router();

router.use(authMiddleware);
router.use(requireRole("ADMIN"));

router.post("/", validateRequest(createConfigurationSchema), createConfiguration);

router.patch("/:configId", validateRequest(updateConfigurationSchema), updateConfiguration);

router.delete("/:configId", deleteConfiguration);

export default router;
