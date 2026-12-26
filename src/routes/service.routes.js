import express from "express";

import {
  createService,
  getAllServices,
  getServiceById,
  getMyServices,
  updateService,
  deleteService,
  getAllServicesForAdmin,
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
router.get(
  "/technician/my-services",
  verifyToken,
  verifyTechnician,
  getMyServices,
);

router.post("/", verifyToken, verifyTechnician, createService);

router.patch("/:id", verifyToken, verifyTechnician, updateService);

router.delete("/:id", verifyToken, verifyTechnician, deleteService);

// Admin routes
router.get("/admin/all", verifyToken, verifyAdmin, getAllServicesForAdmin);

router.patch("/:id/review", verifyToken, verifyAdmin, reviewService);

export default router;
