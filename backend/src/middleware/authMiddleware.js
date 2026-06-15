import jwt from "jsonwebtoken";
import { prisma } from "../config/db.js";

// read the token from the request
// check if token is valid
export const authMiddleware = async (req, res, next) => {
    console.log("Auth middleware reached");
    let token;

    const authHeader = req.headers?.authorization;

    if (authHeader && authHeader.startsWith("Bearer ")) {
        token = authHeader.split(" ")[1];
    } else if (req.cookies?.jwt) {
        token = req.cookies.jwt;
    }

    if (!token) {
        return res.status(401).json({ error: "Not authorized, no token provided" });
    }

    try {
        // verify token and extract the user id
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await prisma.user.findUnique({
            where: { id: decoded.id }
        });

        if (!user) {
            return res.status(401).json({ error: "User no longer exists" });
        }

        req.user = user
        next();
    } catch (err) {
        return res.status(401).json({ error: "Not authorized, token failed" });
    }
}