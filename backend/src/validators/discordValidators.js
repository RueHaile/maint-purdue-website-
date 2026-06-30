import { z } from "zod";

const notifyLabSchema = z.object({
    machineName: z.string().min(1, "machineName is required"),
    status: z.string().min(1, "status is required"),
    labName: z.string().min(1, "labName is required"),
    reportedBy: z.string().optional(),
    note: z.string().optional(),
    scheduledFor: z.string().optional(),
});

export { notifyLabSchema };
