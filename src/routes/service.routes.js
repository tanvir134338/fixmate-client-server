import express from "express";

import {
  createService,
  getAllServices,
  getServiceById,
  updateService,
  deleteService,
  reviewService,
} from "../controllers/service.controller.js";

import {
  verifyToken,
  verifyTechnician,
  verifyAdmin,
} from "../middleware/auth.middleware.js";

const router = express.Router();

// Public routes
router.get("/", getAllServices);
router.get("/:id", getServiceById);

// Technician routes
router.post("/", verifyToken, verifyTechnician, createService);
router.patch("/:id", verifyToken, verifyTechnician, updateService);
router.delete("/:id", verifyToken, verifyTechnician, deleteService);

// Admin routes
router.patch("/:id/review", verifyToken, verifyAdmin, reviewService);

export default router;
