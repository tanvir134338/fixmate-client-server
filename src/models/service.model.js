import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
  {
    technicianId: {
      type: String,
      required: true,
      index: true,
    },

    technicianName: {
      type: String,
      required: true,
      trim: true,
    },

    technicianEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      required: true,
      trim: true,
    },

    basePrice: {
      type: Number,
      required: true,
      min: 0.01,
    },

    estimatedDuration: {
      type: String,
      required: true,
      trim: true,
    },

    serviceMode: {
      type: String,
      enum: ["Home Visit", "Shop Drop-off"],
      required: true,
    },

    image: {
      type: String,
      default: "",
    },

    serviceArea: {
      type: String,
      required: true,
      trim: true,
    },

    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },

    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

// Search and filtering indexes
serviceSchema.index({
  approvalStatus: 1,
  isAvailable: 1,
  category: 1,
});

serviceSchema.index({
  title: "text",
  description: "text",
  category: "text",
});

const Service = mongoose.model("Service", serviceSchema);

export default Service;
