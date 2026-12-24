import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    customerId: {
      type: String,
      required: true,
      index: true,
    },

    technicianId: {
      type: String,
      required: true,
      index: true,
    },

    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },

    // Service snapshot
    serviceTitle: {
      type: String,
      required: true,
    },

    serviceCategory: {
      type: String,
      required: true,
    },

    serviceImage: {
      type: String,
      default: "",
    },

    // Customer snapshot
    customerName: {
      type: String,
      required: true,
    },

    customerEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    phone: {
      type: String,
      required: true,
    },

    address: {
      type: String,
      required: true,
    },

    // Technician snapshot
    technicianName: {
      type: String,
      required: true,
    },

    technicianEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    preferredDate: {
      type: Date,
      required: true,
    },

    problemDescription: {
      type: String,
      required: true,
      minlength: 20,
      trim: true,
    },

    status: {
      type: String,
      enum: [
        "requested",
        "accepted",
        "in-progress",
        "completed",
        "rejected",
        "cancelled",
      ],
      default: "requested",
    },

    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid"],
      default: "unpaid",
    },

    finalAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  },
);

// Booking search and dashboard indexes
bookingSchema.index({ customerId: 1, createdAt: -1 });
bookingSchema.index({ technicianId: 1, status: 1 });
bookingSchema.index({ serviceId: 1, status: 1 });

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
