import express from "express";

import {
  createBooking,
  getCustomerBookings,
  getTechnicianBookings,
  updateBookingStatus,
  cancelBooking,
} from "../controllers/booking.controller.js";

import {
  verifyToken,
  verifyCustomer,
  verifyTechnician,
} from "../middleware/auth.middleware.js";

const router = express.Router();

// Customer routes
router.post("/", verifyToken, verifyCustomer, createBooking);
router.get("/customer", verifyToken, verifyCustomer, getCustomerBookings);
router.patch("/:id/cancel", verifyToken, verifyCustomer, cancelBooking);

// Technician routes
router.get("/technician", verifyToken, verifyTechnician, getTechnicianBookings);
router.patch("/:id/status", verifyToken, verifyTechnician, updateBookingStatus);

export default router;
