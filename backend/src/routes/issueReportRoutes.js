import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { createIssueReportSchema } from "../validators/issueReportValidators.js";
import { createIssueReport, resolveIssueReport } from "../controllers/issueReportController.js";

const router = Router();

router.use(authMiddleware);

// Any authenticated user (STUDENT/PEER_MENTOR/ADMIN) can report an issue.
router.post("/:equipmentId/issue-reports", validateRequest(createIssueReportSchema), createIssueReport);

router.patch(
    "/:equipmentId/issue-reports/:issueReportId/resolve",
    requireRole("ADMIN", "PEER_MENTOR"),
    resolveIssueReport
);

export default router;
