import express from "express";
import multer from "multer";
import FormData from "form-data";
import axios from "axios";

import {
  verifyToken,
  verifyTechnician,
  verifyAdmin,
} from "../middleware/auth.middleware.js";

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed."));
    }

    cb(null, true);
  },
});

// Upload image to ImgBB
router.post(
  "/",
  verifyToken,
  (req, res, next) => {
    if (req.user.role === "technician") {
      return verifyTechnician(req, res, next);
    }

    if (req.user.role === "admin") {
      return verifyAdmin(req, res, next);
    }

    return res.status(403).json({
      success: false,
      message: "Access denied.",
    });
  },
  upload.single("image"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select an image.",
        });
      }

      const apiKey = process.env.IMGBB_API_KEY;

      if (!apiKey) {
        return res.status(500).json({
          success: false,
          message: "ImgBB API key is not configured.",
        });
      }

      const formData = new FormData();

      formData.append("image", req.file.buffer.toString("base64"));

      const response = await axios.post(
        "https://api.imgbb.com/1/upload",
        formData,
        {
          params: {
            key: apiKey,
          },
          headers: formData.getHeaders(),
        },
      );

      return res.status(200).json({
        success: true,
        message: "Image uploaded successfully.",
        data: {
          url: response.data.data.url,
          displayUrl: response.data.data.display_url,
          deleteUrl: response.data.data.delete_url,
        },
      });
    } catch (error) {
      console.error(
        "Image upload error:",
        error.response?.data || error.message,
      );

      return res.status(500).json({
        success: false,
        message: "Failed to upload image.",
      });
    }
  },
);

export default router;
