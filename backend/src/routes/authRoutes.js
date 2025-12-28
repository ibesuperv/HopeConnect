//authRoutes.js
import express from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/mysql/User.js";

const router = express.Router();

const formatPhoneNumber = (number) => {
    const str = number.toString().trim();
    return str.startsWith('+91') ? str : `+91${str}`;
};

const generateToken = (userId) => {
    return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "15d" });
};

router.post('/register', async (req, res) => {
    try {
        const { email, username, password, mobile, role } = req.body;

        if (!username || !email || !password || !mobile || !role) {
            return res.status(400).json({ message: "All fields are required" });
        }

        if (!["donor", "ngo_officer"].includes(role)) {
            return res.status(400).json({ message: "Invalid role" });
        }

        if (password.length < 6) return res.status(400).json({ message: "Password must be at least 6 chars" });
        if (username.length < 3) return res.status(400).json({ message: "Username must be at least 3 chars" });
        if (!/^\d{10}$/.test(mobile)) return res.status(400).json({ message: "Mobile must be 10 digits" });

        const existingEmail = await User.findOne({ where: { email } });
        if (existingEmail) return res.status(400).json({ message: "Email already exists" });

        const profileImage = `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`;

        const user = await User.create({
            email,
            username,
            password_hash: password,
            mobile: formatPhoneNumber(mobile),
            role,
            profile_image: profileImage
        });

        const token = generateToken(user.id);

        res.status(201).json({
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                profileImage: user.profile_image,
                mobile: user.mobile,
                role: user.role,
                createdAt: user.created_at
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});


router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ message: "All fields are required" });

        const user = await User.findOne({ where: { email } });
        if (!user) return res.status(400).json({ message: "Invalid credentials" });

        const isPasswordCorrect = await user.comparePassword(password);
        if (!isPasswordCorrect) return res.status(400).json({ message: "Invalid credentials" });

        const token = generateToken(user.id);

        res.status(200).json({
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                profileImage: user.profile_image,
                mobile: user.mobile,
                role: user.role,
                createdAt: user.created_at
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});


export default router;
