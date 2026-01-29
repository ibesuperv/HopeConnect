// auth.middleware.js 

import jwt from "jsonwebtoken";
import { User } from "../models/mysql/User.js"; 

export const protectRoute = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({ message: "No authentication token, access denied" });
        }

        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findByPk(decoded.userId, {
            attributes: { exclude: ["password_hash"] } 
        });

        if (!user) {
            return res.status(401).json({ message: "Token is not valid" });
        }

        req.user = user; 
        next();

    } catch (error) {
        console.error("Authorization error: ", error);
        return res.status(401).json({ message: error.message });
    }
};

export const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user) return res.status(401).json({ message: "Unauthorized" });

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ message: "Forbidden: You do not have access" });
        }

        next();
    };
};
