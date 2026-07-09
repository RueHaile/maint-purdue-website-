import cron from "node-cron";
import { runStatusDigest } from "./statusDigest.js";
import { runMaintenanceReminders } from "./maintenanceReminders.js";

const TZ = process.env.CRON_TIMEZONE || "America/Indiana/Indianapolis";

export function startCronJobs() {
    cron.schedule(
        "0 0 * * *",
        async () => {
            try {
                await runStatusDigest();
            } catch (err) {
                console.error("Status digest cron failed:", err);
            }
            try {
                await runMaintenanceReminders();
            } catch (err) {
                console.error("Maintenance reminders cron failed:", err);
            }
        },
        { timezone: TZ }
    );

    console.log(`Cron jobs scheduled (timezone: ${TZ})`);
}
