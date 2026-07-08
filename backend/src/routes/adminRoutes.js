import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/requireRole.js";
import { runStatusDigest } from "../cron/statusDigest.js";
import { runMaintenanceReminders } from "../cron/maintenanceReminders.js";

const router = Router();

router.use(authMiddleware);
router.use(requireRole("ADMIN"));

// Manual triggers so the cron logic is testable without waiting for real midnight.
router.post("/cron/status-digest", async (req, res) => {
    try {
        const result = await runStatusDigest();
        return res.status(200).json(result);
    } catch (error) {
        console.error("Error running status digest:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
});

router.post("/cron/maintenance-reminders", async (req, res) => {
    try {
        const result = await runMaintenanceReminders();
        return res.status(200).json(result);
    } catch (error) {
        console.error("Error running maintenance reminders:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
});

export default router;
