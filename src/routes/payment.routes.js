import express from "express";

import {
  createCheckoutSession,
  verifyCheckoutSession,
} from "../controllers/payment.controller.js";

import { verifyToken, verifyCustomer } from "../middleware/auth.middleware.js";

const router = express.Router();

// Create Stripe Checkout Session
router.post(
  "/create-checkout-session",
  verifyToken,
  verifyCustomer,
  createCheckoutSession,
);

// Verify Stripe Checkout Session
router.get("/verify", verifyToken, verifyCustomer, verifyCheckoutSession);

export default router;
