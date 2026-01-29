// multer.js
import { CloudinaryStorage } from "multer-storage-cloudinary";
import multer from "multer";
import cloudinary from "./cloudinary.js";

const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: "receipts",
        allowed_formats: ["jpg", "jpeg", "png"],
    },
});

export const upload = multer({ storage });
