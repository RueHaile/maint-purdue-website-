import { z } from "zod";

const notifyLabSchema = z.object({
    machineName: z.string().min(1, "machineName is required"),
    status: z.string().min(1, "status is required"),
    labName: z.string().min(1, "labName is required"),
    reportedBy: z.string().optional(),
    note: z.string().optional(),
    scheduledFor: z.string().optional(),
});

const peerMentorReportSchema = z.object({
    lab: z.string().min(1, "lab is required"),
    date: z.string().min(1, "date is required"),
    name: z.string().min(1, "name is required"),
    machine: z.string().min(1, "machine is required"),
    maintenanceDone: z.string().min(1, "maintenanceDone is required"),
});

const maintainerReportSchema = z.object({
    lab: z.string().min(1, "lab is required"),
    date: z.string().min(1, "date is required"),
    name: z.string().min(1, "name is required"),
    machine: z.string().min(1, "machine is required"),
    machineStatus: z.enum(["Working", "Out of order", "Down"], {
        error: "machineStatus must be Working, Out of order, or Down",
    }),
});

export { notifyLabSchema, peerMentorReportSchema, maintainerReportSchema };
