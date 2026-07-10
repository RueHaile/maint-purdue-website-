import { Router } from "express";
import { sendDiscordMessage, sendDiscordMessageTo } from "../utils/Discord.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  notifyLabSchema,
  peerMentorReportSchema,
  maintainerReportSchema,
} from "../validators/discordValidators.js";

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

router.post("/peer-mentor-report", validateRequest(peerMentorReportSchema), async (req, res) => {
  try {
    const { lab, date, name, machine, maintenanceDone } = req.body;

    const message = `**Peer Mentor Maintenance Report**
Lab: ${lab}
Date: ${date}
Submitted by: ${name}
Machine: ${machine}
Maintenance done: ${maintenanceDone}`;

    await sendDiscordMessageTo(process.env.DISCORD_PEER_MENTOR_WEBHOOK_URL, message);

    res.json({ message: "Discord notification sent" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to send Discord notification" });
  }
});

router.post("/maintainer-report", validateRequest(maintainerReportSchema), async (req, res) => {
  try {
    const { lab, date, name, machine, machineStatus } = req.body;

    const message = `**Maintainer Report**
Lab: ${lab}
Date: ${date}
Submitted by: ${name}
Machine: ${machine}
Machine status: ${machineStatus}`;

    await sendDiscordMessageTo(process.env.DISCORD_MAINTAINER_WEBHOOK_URL, message);

    res.json({ message: "Discord notification sent" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to send Discord notification" });
  }
});

export default router;
