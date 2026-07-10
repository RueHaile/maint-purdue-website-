import { z } from "zod";

const updateStatusSchema = z.object({
    color: z.enum(["GREEN", "YELLOW", "RED"], {
        error: "color must be GREEN, YELLOW, or RED",
    }),
    reason: z.string().min(1, "Reason is required"),
    reportedBy: z.string().min(1, "Reporter name is required"),
    statusDate: z.string().min(1, "Date is required"),
    notes: z.string().optional(),
});

export { updateStatusSchema };
