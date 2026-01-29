// index.js
import express from "express";
import cors from "cors";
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
app.use(
  cors({
    origin: (origin, callback) => {
      console.log("🔎 CORS check for origin:", origin);

      const allowed = [
        "http://localhost:5173",
        "http://192.168.43.104:5173",
      ];

      if (!origin || allowed.includes(origin)) {
        console.log("✅ CORS allowed");
        callback(null, true);
      } else {
        console.log("❌ CORS blocked");
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);


app.use((req, res, next) => {
  console.log("──────────────");
  console.log("➡️ METHOD:", req.method);
  console.log("➡️ URL:", req.originalUrl);
  console.log("➡️ Origin:", req.headers.origin);
  console.log("➡️ Host:", req.headers.host);
  console.log("➡️ User-Agent:", req.headers["user-agent"]);
  next();
});


app.use(express.json());
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/orgs", orgRoutes);
app.use("/api/v1/projects", projectRoutes);
app.use("/api/v1/donations", donationRoutes);
app.use("/api/v1/disbursements", disbursementRoutes);
app.use("/api/v1/receipts", receiptRoutes);



app.get("/", (req, res) => {
    res.send("Transparent Charity Tracker API is running!");
});

app.listen(PORT, async () => {
    console.log(`Server is running on port ${PORT}`);

    await connectDB();
    await connectMySQL();
});
