// authRoutes.js
import express from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/mysql/User.js";
import { protectRoute } from "../middleware/auth.middleware.js";

const router = express.Router();

const formatPhoneNumber = (number) => {
    const str = number.toString().trim();
    return str.startsWith("+91") ? str : `+91${str}`;
};

const generateToken = (userId) => {
    return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "15d" });
};

router.post("/register", async (req, res) => {
    try {
        const { email, username, password, mobile, role } = req.body;

        if (!email || !username || !password || !mobile || !role) {
            return res.status(400).json({ message: "All fields are required" });
        }

        if (!["donor", "ngo_officer"].includes(role)) {
            return res.status(400).json({ message: "Invalid role" });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters" });
        }

        if (username.length < 3) {
            return res.status(400).json({ message: "Username must be at least 3 characters" });
        }

        if (!/^\d{10}$/.test(mobile)) {
            return res.status(400).json({ message: "Mobile must be 10 digits" });
        }

        const emailExists = await User.findOne({ where: { email } });
        if (emailExists) {
            return res.status(400).json({ message: "Email already exists" });
        }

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
                mobile: user.mobile,
                role: user.role,
                profileImage: user.profile_image
            }
        });
    } catch (error) {
        res.status(500).json({ message: "Internal server error" });
    }
});

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "All fields are required" });
        }

        const user = await User.findOne({ where: { email } });
        if (!user) {
            return res.status(400).json({ message: "Invalid credentials" });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(400).json({ message: "Invalid credentials" });
        }

        const token = generateToken(user.id);

        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                mobile: user.mobile,
                role: user.role,
                profileImage: user.profile_image
            }
        });
    } catch (error) {
        res.status(500).json({ message: "Internal server error" });
    }
});

router.put("/me", protectRoute, async (req, res) => {
    try {
        const { email, username, mobile } = req.body;

        if (email) {
            const exists = await User.findOne({ where: { email } });
            if (exists && exists.id !== req.user.id) {
                return res.status(400).json({ message: "Email already in use" });
            }
        }

        if (username && username.length < 3) {
            return res.status(400).json({ message: "Username must be at least 3 characters" });
        }

        if (mobile && !/^\d{10}$/.test(mobile)) {
            return res.status(400).json({ message: "Mobile must be 10 digits" });
        }

        const updates = {};

        if (email) updates.email = email;
        if (mobile) updates.mobile = formatPhoneNumber(mobile);

        if (username && username !== req.user.username) {
            updates.username = username;
            updates.profile_image = `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`;
        }

        await req.user.update(updates);

        res.json({
            id: req.user.id,
            username: req.user.username,
            email: req.user.email,
            mobile: req.user.mobile,
            role: req.user.role,
            profileImage: req.user.profile_image
        });
    } catch (error) {
        res.status(500).json({ message: "Internal server error" });
    }
});

router.put("/change-password", protectRoute, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: "All fields are required" });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters" });
        }

        const user = await User.findByPk(req.user.id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(400).json({ message: "Current password is incorrect" });
        }

        user.password_hash = newPassword;
        await user.save();

        res.json({ message: "Password updated successfully" });
    } catch (error) {
        res.status(500).json({ message: "Internal server error" });
    }
});

export default router;
