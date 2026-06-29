import { Router } from "express";
import { sendDiscordMessage } from "../utils/Discord.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { notifyLabSchema } from "../validators/discordValidators.js";

const router = Router();

router.use(authMiddleware);

router.post("/notify-lab", validateRequest(notifyLabSchema), async (req, res) => {
  if (!["ADMIN", "PEER_MENTOR"].includes(req.user.role)) {
    return res.status(403).json({ message: "Not authorized to send Discord notifications" });
  }

  try {
    const { machineName, status, labName, reportedBy, note, scheduledFor } = req.body;

    const message = `**Machine Status Update**
Lab: ${labName}
Machine: ${machineName}
Status: ${status}
${scheduledFor ? `Scheduled for: ${scheduledFor}\n` : ""}Reported by: ${reportedBy}
Note: ${note || "No note provided"}`;

    await sendDiscordMessage(message);

    res.json({ message: "Discord notification sent" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to send Discord notification" });
  }
});

export default router;
