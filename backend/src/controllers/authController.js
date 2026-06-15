import { prisma } from "../config/db.js"
import bcrypt from "bcryptjs"
import { generateToken } from "../utils/generateToken.js"

const register = async (req, res) => {
    const { name, email, password } = req.body;

    try {
        //Check to see if user already exists
        const userExists = await prisma.user.findUnique({
            where: { email: email },
        });

        if (userExists) {
            return res.status(400).json({ error: "User already exist with this email" });
        }

        //Hash Password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        //Create user
        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword
            }
        });

        // generate JWT token
        const token = generateToken(user.id, res);

        return res.status(201).json({
            status: "success",
            data: {
                user: {
                    id: user.id,
                    name: name,
                    email: email
                },
                token
            }
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "Internal server error" });
    }
}

const login = async (req, res) => {
    const { email, password } = req.body;

    try {
        // check if user email exist in the table
        const user = await prisma.user.findUnique({
            where: { email: email },
        });

        if (!user) {
            return res
                .status(401)
                .json({ error: "Invalid email or password" });
        }

        //verify password
        const isPasswordValid = await bcrypt.compare(password, user.password)

        if (!isPasswordValid) {
            return res
                .status(401)
                .json({ error: "Invalid email or password" });
        }

        // generate JWT token
        const token = generateToken(user.id, res);

        return res.status(200).json({
            status: "success",
            data: {
                user: {
                    id: user.id,
                    name: user.name,
                    email: email
                },
                token
            }
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const logout = async (req, res) => {
    res.cookie("jwt", "", {
        httpOnly: true,
        expires: new Date(0)
    });
    res.status(200).json({
        status: "success",
        message: "Logged out successfully"
    });
};

export { register, login, logout }