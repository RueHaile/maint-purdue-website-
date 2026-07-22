import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { createincidentReportSchema } from "../validators/incidentReportValidators.js";
import { createincidentReport, resolveincidentReport } from "../controllers/incidentReportController.js";

const router = Router();

router.use(authMiddleware);

// Any authenticated user (STUDENT/PEER_MENTOR/ADMIN) can report an issue.
router.post("/:equipmentId/issue-reports", validateRequest(createincidentReportSchema), createincidentReport);

router.patch(
    "/:equipmentId/issue-reports/:incidentReportId/resolve",
    requireRole("ADMIN", "PEER_MENTOR"),
    resolveincidentReport
);

export default router;
