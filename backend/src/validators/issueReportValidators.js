import { z } from "zod";

const createincidentReportSchema = z.object({
    issueDescription: z.string().min(1, "Issue description is required"),
    reportedBy: z.string().min(1, "Reported by is required"),
    reportedDate: z.string().min(1, "Date is required"),
    frequency: z.enum(["RARE", "OCCASIONAL", "FREQUENT", "CONSTANT"], {
        error: "frequency must be RARE, OCCASIONAL, FREQUENT, or CONSTANT",
    }),
    stillUsable: z.boolean(),
    notes: z.string().optional(),
    flagStatus: z.boolean().optional(),
});

export { createincidentReportSchema };
