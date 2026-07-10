import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { getEquipmentQr, getAllEquipmentQrZip } from "../controllers/qrController.js";

const router = Router();

router.use(authMiddleware);

// requireRole is scoped per-route (not router.use()) because this router is
// mounted on the same /api/equipment prefix as other routers (maintenance
// logs, issue reports, status, the plain equipment GET) — an unscoped
// router.use(requireRole(...)) here would intercept every request that
// passes through this prefix, not just /qr routes, 403-ing unrelated
// endpoints for non-admins before they ever reach their real router.
router.get("/qr/bulk", requireRole("ADMIN"), getAllEquipmentQrZip);
router.get("/:equipmentId/qr", requireRole("ADMIN"), getEquipmentQr);

export default router;
