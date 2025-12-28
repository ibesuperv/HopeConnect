// index.js
import express from "express";
import "dotenv/config";
import authRoutes from "./routes/authRoutes.js";
import { connectDB } from "./lib/db.js";        
import { connectMySQL } from "./lib/mysql.js";  
import orgRoutes from "./routes/orgRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import receiptRoutes from "./routes/receiptRoutes.js";
import disbursementRoutes from "./routes/disbursementRoutes.js";
import donationRoutes from "./routes/donationRoutes.js";


const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/organizations",orgRoutes)
app.use("/api/projects",projectRoutes)

app.use("/api/disbursement",disbursementRoutes)
app.use("/api/receipts",receiptRoutes)
app.use("/api/donations",donationRoutes)



app.get("/", (req, res) => {
    res.send("Transparent Charity Tracker API is running!");
});

app.listen(PORT, async () => {
    console.log(`Server is running on port ${PORT}`);
    
    await connectDB();
    await connectMySQL();    
});
