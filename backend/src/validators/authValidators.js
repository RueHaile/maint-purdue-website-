import { z } from "zod";

const registerSchema = z.object({
    name: z.string().min(1, "Name is required").optional(),
    email: z.string().email("Must be a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
});

const loginSchema = z.object({
    email: z.string().email("Must be a valid email address"),
    password: z.string().min(1, "Password is required"),
});

export { registerSchema, loginSchema };
