export const validateRequest = (schema) => {
    return (req, res, next) => {
        const result = schema.safeParse(req.body);

        if (!result.success) {
            // Use Zod's built-in flatten helper
            const { fieldErrors } = result.error.flatten();

            // Convert { fieldName: ["error1", "error2"] } into a readable string
            const errorMessages = Object.entries(fieldErrors)
                .map(([field, errors]) => `${field}: ${errors.join(", ")}`)
                .join(" | ");

            // Fallback just in case it's a top-level form error
            const finalMessage = errorMessages || result.error.message;

            return res.status(400).json({ message: finalMessage });
        }

        next();
    };
};