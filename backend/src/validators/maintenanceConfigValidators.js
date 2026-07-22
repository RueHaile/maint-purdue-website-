import { z } from "zod";

const intervalUnitEnum = z.enum(["HOUR", "DAY", "WEEK", "MONTH"], {
    error: "intervalUnit must be HOUR, DAY, WEEK, or MONTH",
});

const createConfigurationSchema = z.object({
    equipmentId: z.string().uuid(),
    name: z.string().min(1, "Config name is required"),
    intervalValue: z.coerce.number().int().positive(),
    intervalUnit: intervalUnitEnum,
    startDate: z.string().min(1).optional(),
    userDefinedDataFields: z.record(z.string(), z.any()).optional(),
});

const updateConfigurationSchema = z
    .object({
        name: z.string().min(1, "Config name is required").optional(),
        intervalValue: z.coerce.number().int().positive().optional(),
        intervalUnit: intervalUnitEnum.optional(),
        startDate: z.string().min(1).optional(),
        userDefinedDataFields: z.record(z.string(), z.any()).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, { message: "At least one field must be provided" });

export { createConfigurationSchema, updateConfigurationSchema };
