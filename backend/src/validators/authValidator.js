import { z } from "zod";

const registerSchema = z.object({
    fullName: z.string().min(1, "Full name is required"),
    studentId: z.string().min(1, "Student ID is required"),
    email: z
        .string()
        .email("Must be a valid email address")
        .refine((email) => email.toLowerCase().endsWith("@purdue.edu"), {
            message: "Only use your @purdue.edu email address",
        }),
    password: z.string().min(8, "Password must be at least 8 characters"),
});

const loginSchema = z.object({
    email: z.string().email("Must be a valid email address"),
    password: z.string().min(1, "Password is required"),
});

export { registerSchema, loginSchema };