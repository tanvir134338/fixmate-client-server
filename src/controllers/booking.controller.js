import mongoose from "mongoose";
import Booking from "../models/booking.model.js";
import Service from "../models/service.model.js";

// Create a booking (Customer only)
export const createBooking = async (req, res) => {
  try {
    const { serviceId, phone, address, preferredDate, problemDescription } =
      req.body;

    if (
      !serviceId ||
      !phone?.trim() ||
      !address?.trim() ||
      !preferredDate ||
      !problemDescription?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required booking information.",
      });
    }

    if (!mongoose.isValidObjectId(serviceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid service ID.",
      });
    }

    if (problemDescription.trim().length < 20) {
      return res.status(400).json({
        success: false,
        message: "Problem description must be at least 20 characters.",
      });
    }

    const bookingDate = new Date(preferredDate);

    if (Number.isNaN(bookingDate.getTime()) || bookingDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Please select a future date.",
      });
    }

    const service = await Service.findOne({
      _id: serviceId,
      approvalStatus: "approved",
      isAvailable: true,
    });

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found or unavailable.",
      });
    }

    if (service.technicianId === req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You cannot book your own service.",
      });
    }

    // Prevent duplicate active bookings
    const existingBooking = await Booking.findOne({
      customerId: req.user.id,
      serviceId,
      status: {
        $in: ["requested", "accepted", "in-progress"],
      },
    });

    if (existingBooking) {
      return res.status(409).json({
        success: false,
        message: "You already have an active booking for this service.",
      });
    }

    const booking = await Booking.create({
      customerId: req.user.id,
      technicianId: service.technicianId,

      serviceId: service._id,
      serviceTitle: service.title,
      serviceCategory: service.category,
      serviceImage: service.image,

      customerName: req.user.name,
      customerEmail: req.user.email,

      phone: phone.trim(),
      address: address.trim(),

      technicianName: service.technicianName,
      technicianEmail: service.technicianEmail,

      preferredDate: bookingDate,
      problemDescription: problemDescription.trim(),

      status: "requested",
      paymentStatus: "unpaid",
      finalAmount: 0,
    });

    return res.status(201).json({
      success: true,
      message: "Booking request submitted successfully.",
      data: booking,
    });
  } catch (error) {
    console.error("Create booking error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create booking.",
    });
  }
};

// Get customer's own bookings
export const getCustomerBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      customerId: req.user.id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: bookings.length,
      data: bookings,
    });
  } catch (error) {
    console.error("Get customer bookings error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch bookings.",
    });
  }
};

// Get technician's own bookings
export const getTechnicianBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      technicianId: req.user.id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: bookings.length,
      data: bookings,
    });
  } catch (error) {
    console.error("Get technician bookings error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch bookings.",
    });
  }
};

// Update booking status (Technician only)
export const updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, finalAmount } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }

    const booking = await Booking.findOne({
      _id: id,
      technicianId: req.user.id,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found or access denied.",
      });
    }

    const allowedTransitions = {
      requested: ["accepted", "rejected"],
      accepted: ["in-progress"],
      "in-progress": ["completed"],
    };

    if (!allowedTransitions[booking.status]?.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking status transition.",
      });
    }

    if (status === "completed") {
      if (!Number.isFinite(Number(finalAmount)) || Number(finalAmount) <= 0) {
        return res.status(400).json({
          success: false,
          message: "Final amount must be greater than zero.",
        });
      }

      booking.finalAmount = Number(finalAmount);
    }

    booking.status = status;

    await booking.save();

    return res.status(200).json({
      success: true,
      message: "Booking status updated successfully.",
      data: booking,
    });
  } catch (error) {
    console.error("Update booking status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update booking status.",
    });
  }
};

// Cancel booking (Customer only)
export const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }

    const booking = await Booking.findOne({
      _id: id,
      customerId: req.user.id,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found or access denied.",
      });
    }

    if (booking.status !== "requested") {
      return res.status(400).json({
        success: false,
        message: "Only requested bookings can be cancelled.",
      });
    }

    booking.status = "cancelled";

    await booking.save();

    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully.",
      data: booking,
    });
  } catch (error) {
    console.error("Cancel booking error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel booking.",
    });
  }
};
