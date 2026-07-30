import { prisma } from "../config/db.js";
import bcrypt from "bcryptjs";
import { generateToken } from "../utils/generateToken.js";

const register = async (req, res) => {
    const { email, password, fullName, studentId } = req.body;

    // Check if user already exists
    const userExists = await prisma.user.findUnique({
        where: { email: email },
    });

    if (userExists) {
        return res
            .status(400)
            .json({ error: "User already exists with this email" });
    }

    // Hash Password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create User — everyone self-registers as a STUDENT (schema default). promotion to PEER_MENTOR happens via the admin-reviewed application flow.
    const user = await prisma.user.create({
        data: {
            email,
            password: hashedPassword,
            fullName,
            studentId,
        },
    });

    // Generate JWT Token
    const token = generateToken(user.id, res);

    res.status(201).json({
        status: "success",
        data: {
            user: {
                id: user.id,
                email: email,
                role: user.role,
                fullName: user.fullName,
            },
            token,
        },
    });
};

const login = async (req, res) => {
    const { email, password } = req.body;

    // Check if user email exists in the table
    const user = await prisma.user.findUnique({
        where: { email: email },
    });

    if (!user) {
        return res.status(401).json({ error: "1Invalid email or password" });
    }

    // verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    // const isPasswordValid = password === user.password;

    if (!isPasswordValid) {
        return res.status(401).json({ error: "2Invalid email or password" });
    }

    // Generate JWT Token
    const token = generateToken(user.id, res);

    res.status(201).json({
        status: "success",
        data: {
            user: {
                id: user.id,
                email: email,
                role: user.role,
                fullName: user.fullName,
            },
            token,
        },
    });
};

const logout = async (req, res) => {
    res.cookie("jwt", "", {
        httpOnly: true,
        expires: new Date(0),
    });
    res.status(200).json({
        status: "success",
        message: "Logged out successfully",
    });
};

const getMe = async (req, res) => {
    res.status(200).json({
        status: "success",
        data: {
            user: {
                id: req.user.id,
                email: req.user.email,
                role: req.user.role,
                fullName: req.user.fullName,
            },
        },
    });
};

export { register, login, logout, getMe };