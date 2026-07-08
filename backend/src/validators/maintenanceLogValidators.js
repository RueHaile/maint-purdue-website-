import { z } from "zod";

const createMaintenanceLogSchema = z.object({
    configId: z.string().uuid().nullable().optional(),
    workPerformed: z.string().min(1, "Description of work performed is required"),
    performedBy: z.string().min(1, "Performed by is required"),
    maintenanceDate: z.string().min(1, "Date is required"),
    notes: z.string().optional(),
    partsUsed: z.array(z.string()).optional(),
});

export { createMaintenanceLogSchema };
