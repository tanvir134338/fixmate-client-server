import mongoose from "mongoose";
import Service from "../models/service.model.js";

// Create a new service
export const createService = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      basePrice,
      estimatedDuration,
      serviceMode,
      image,
      serviceArea,
    } = req.body;

    // Validate required fields
    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      basePrice === undefined ||
      basePrice === null ||
      typeof estimatedDuration !== "string" ||
      !estimatedDuration.trim() ||
      !["Home Visit", "Shop Drop-off"].includes(serviceMode) ||
      typeof serviceArea !== "string" ||
      !serviceArea.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields.",
      });
    }

    // Validate base price
    if (!Number.isFinite(Number(basePrice)) || Number(basePrice) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Base price must be greater than zero.",
      });
    }

    // Create service
    const service = await Service.create({
      technicianId: req.user.id,
      technicianName: req.user.name,
      technicianEmail: req.user.email,
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      basePrice: Number(basePrice),
      estimatedDuration: estimatedDuration.trim(),
      serviceMode,
      image: image || "",
      serviceArea: serviceArea.trim(),
      approvalStatus: "pending",
      isAvailable: true,
    });

    return res.status(201).json({
      success: true,
      message: "Service submitted for admin approval.",
      data: service,
    });
  } catch (error) {
    console.error("Create service error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create service.",
    });
  }
};

// Get all approved and available services
export const getAllServices = async (req, res) => {
  try {
    const { search, category, serviceMode, sort } = req.query;

    const filter = {
      approvalStatus: "approved",
      isAvailable: true,
    };

    if (category && category !== "All Categories") {
      filter.category = category;
    }

    if (serviceMode && ["Home Visit", "Shop Drop-off"].includes(serviceMode)) {
      filter.serviceMode = serviceMode;
    }

    if (search?.trim()) {
      const searchRegex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i",
      );

      filter.$or = [{ title: searchRegex }, { category: searchRegex }];
    }

    let sortOption = { createdAt: -1 };

    if (sort === "price-low") {
      sortOption = { basePrice: 1 };
    } else if (sort === "price-high") {
      sortOption = { basePrice: -1 };
    }

    const services = await Service.find(filter).sort(sortOption);

    return res.status(200).json({
      success: true,
      total: services.length,
      data: services,
    });
  } catch (error) {
    console.error("Get services error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch services.",
    });
  }
};

// Get a single approved service by ID
export const getServiceById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    const service = await Service.findOne({
      _id: id,
      approvalStatus: "approved",
      isAvailable: true,
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found or unavailable.",
      });
    }

    return res.status(200).json({
      success: true,
      data: service,
    });
  } catch (error) {
    console.error("Get service error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch service.",
    });
  }
};

// Get technician's own services
export const getMyServices = async (req, res) => {
  try {
    const services = await Service.find({
      technicianId: req.user.id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: services.length,
      data: services,
    });
  } catch (error) {
    console.error("Get my services error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your services.",
    });
  }
};

// Update technician's own service
export const updateService = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    const {
      title,
      description,
      category,
      basePrice,
      estimatedDuration,
      serviceMode,
      image,
      serviceArea,
      isAvailable,
    } = req.body;

    const service = await Service.findOne({
      _id: id,
      technicianId: req.user.id,
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found or access denied.",
      });
    }

    // Track whether actual service information changes
    let serviceDetailsChanged = false;

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid service title.",
        });
      }

      if (service.title !== title.trim()) {
        service.title = title.trim();
        serviceDetailsChanged = true;
      }
    }

    if (description !== undefined) {
      if (typeof description !== "string" || !description.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid description.",
        });
      }

      if (service.description !== description.trim()) {
        service.description = description.trim();
        serviceDetailsChanged = true;
      }
    }

    if (category !== undefined) {
      if (typeof category !== "string" || !category.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid category.",
        });
      }

      if (service.category !== category.trim()) {
        service.category = category.trim();
        serviceDetailsChanged = true;
      }
    }

    if (basePrice !== undefined) {
      if (!Number.isFinite(Number(basePrice)) || Number(basePrice) <= 0) {
        return res.status(400).json({
          success: false,
          message: "Base price must be greater than zero.",
        });
      }

      if (service.basePrice !== Number(basePrice)) {
        service.basePrice = Number(basePrice);
        serviceDetailsChanged = true;
      }
    }

    if (estimatedDuration !== undefined) {
      if (typeof estimatedDuration !== "string" || !estimatedDuration.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid estimated duration.",
        });
      }

      if (service.estimatedDuration !== estimatedDuration.trim()) {
        service.estimatedDuration = estimatedDuration.trim();
        serviceDetailsChanged = true;
      }
    }

    if (serviceMode !== undefined) {
      if (!["Home Visit", "Shop Drop-off"].includes(serviceMode)) {
        return res.status(400).json({
          success: false,
          message: "Invalid service mode.",
        });
      }

      if (service.serviceMode !== serviceMode) {
        service.serviceMode = serviceMode;
        serviceDetailsChanged = true;
      }
    }

    if (image !== undefined) {
      if (typeof image !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid service image.",
        });
      }

      if (service.image !== image) {
        service.image = image;
        serviceDetailsChanged = true;
      }
    }

    if (serviceArea !== undefined) {
      if (typeof serviceArea !== "string" || !serviceArea.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid service area.",
        });
      }

      if (service.serviceArea !== serviceArea.trim()) {
        service.serviceArea = serviceArea.trim();
        serviceDetailsChanged = true;
      }
    }

    // Availability change does not require admin approval
    if (isAvailable !== undefined) {
      if (typeof isAvailable !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "Invalid availability value.",
        });
      }

      service.isAvailable = isAvailable;
    }

    // Only actual service detail changes require re-approval
    if (serviceDetailsChanged) {
      service.approvalStatus = "pending";
    }

    await service.save();

    return res.status(200).json({
      success: true,
      message: serviceDetailsChanged
        ? "Service updated and submitted for approval."
        : "Service updated successfully.",
      data: service,
    });
  } catch (error) {
    console.error("Update service error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update service.",
    });
  }
};

// Delete technician's own service
export const deleteService = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    const service = await Service.findOneAndDelete({
      _id: id,
      technicianId: req.user.id,
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found or access denied.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service deleted successfully.",
    });
  } catch (error) {
    console.error("Delete service error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete service.",
    });
  }
};

// Admin gets all services with optional approval filter
export const getAllServicesForAdmin = async (req, res) => {
  try {
    const { approvalStatus } = req.query;

    const filter = {};

    if (
      approvalStatus &&
      ["pending", "approved", "rejected"].includes(approvalStatus)
    ) {
      filter.approvalStatus = approvalStatus;
    }

    const services = await Service.find(filter).sort({
      approvalStatus: 1,
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      total: services.length,
      data: services,
    });
  } catch (error) {
    console.error("Get admin services error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch services.",
    });
  }
};

// Admin approves or rejects a service
export const reviewService = async (req, res) => {
  try {
    const { id } = req.params;
    const { approvalStatus } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    if (!["approved", "rejected"].includes(approvalStatus)) {
      return res.status(400).json({
        success: false,
        message: "Approval status must be approved or rejected.",
      });
    }

    const service = await Service.findById(id);

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found.",
      });
    }

    if (service.approvalStatus !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending services can be reviewed.",
      });
    }

    service.approvalStatus = approvalStatus;

    await service.save();

    return res.status(200).json({
      success: true,
      message: `Service ${approvalStatus} successfully.`,
      data: service,
    });
  } catch (error) {
    console.error("Review service error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to review service.",
    });
  }
};
