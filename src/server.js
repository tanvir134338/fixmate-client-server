import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { toNodeHandler, fromNodeHeaders } from "better-auth/node";

import connectDB from "./config/connectDB.js";
import { auth } from "./config/auth.js";

import { verifyToken, verifyAdmin } from "./middleware/auth.middleware.js";

import serviceRoutes from "./routes/service.routes.js";
import bookingRoutes from "./routes/booking.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import uploadRoutes from "./routes/upload.routes.js";

dotenv.config();

const app = express();

// CORS Configuration
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  }),
);

// BetterAuth Route
app.all("/api/auth/*splat", toNodeHandler(auth));

// Middleware
app.use(express.json());

// Admin Password Setup (One-Time)
app.post(
  "/api/admin/set-password",
  verifyToken,
  verifyAdmin,
  async (req, res) => {
    try {
      const { newPassword } = req.body;

      // Validate Password
      if (
        typeof newPassword !== "string" ||
        newPassword.length < 8 ||
        newPassword.length > 128
      ) {
        return res.status(400).json({
          success: false,
          message: "Password must be between 8 and 128 characters.",
        });
      }

      // Check whether Admin already has a password
      const existingAccount = await mongoose.connection.db
        .collection("account")
        .findOne({
          userId: req.user.id,
          providerId: "credential",
          password: { $exists: true, $ne: null },
        });

      if (existingAccount) {
        return res.status(409).json({
          success: false,
          message: "Admin password has already been set.",
        });
      }

      // Set Admin Password
      await auth.api.setPassword({
        body: {
          newPassword,
        },
        headers: fromNodeHeaders(req.headers),
      });

      return res.status(200).json({
        success: true,
        message: "Admin password set successfully.",
      });
    } catch (error) {
      console.error("Admin password setup failed:", error.message);

      if (error.message?.toLowerCase().includes("already has a password")) {
        return res.status(409).json({
          success: false,
          message: "Admin password has already been set.",
        });
      }

      return res.status(400).json({
        success: false,
        message: "Unable to set password.",
      });
    }
  },
);

// API Routes
app.use("/api/services", serviceRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/upload/image", uploadRoutes);

// Test Route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "FixMate API is running!",
  });
});

// Start Server
const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`FixMate server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
