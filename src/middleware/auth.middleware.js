import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../config/auth.js";

// Verify user authentication
export const verifyToken = async (req, res, next) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please sign in first.",
      });
    }

    req.user = {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      role: session.user.role || "customer",
    };

    next();
  } catch (error) {
    console.error("Authentication error:", error);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired session.",
    });
  }
};

// Reusable role verification
const verifyRole = (allowedRole, res, req, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized. Please sign in first.",
    });
  }

  if (req.user.role !== allowedRole) {
    return res.status(403).json({
      success: false,
      message: `Access denied. ${allowedRole} only.`,
    });
  }

  next();
};

// Allow only customers
export const verifyCustomer = (req, res, next) => {
  return verifyRole("customer", res, req, next);
};

// Allow only technicians
export const verifyTechnician = (req, res, next) => {
  return verifyRole("technician", res, req, next);
};

// Allow only admins
export const verifyAdmin = (req, res, next) => {
  return verifyRole("admin", res, req, next);
};
