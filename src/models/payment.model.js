import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      unique: true,
    },

    customerId: {
      type: String,
      required: true,
      index: true,
    },

    customerName: {
      type: String,
      required: true,
    },

    customerEmail: {
      type: String,
      required: true,
    },

    technicianId: {
      type: String,
      required: true,
    },

    technicianName: {
      type: String,
      required: true,
    },

    technicianEmail: {
      type: String,
      required: true,
    },

    serviceTitle: {
      type: String,
      required: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 1,
    },

    currency: {
      type: String,
      default: "usd",
      lowercase: true,
    },

    transactionId: {
      type: String,
      required: true,
    },

    stripeSessionId: {
      type: String,
      required: true,
      unique: true,
    },

    paymentStatus: {
      type: String,
      enum: ["paid"],
      default: "paid",
    },

    paidAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

// Payment query indexes
paymentSchema.index({ customerId: 1, createdAt: -1 });
paymentSchema.index({ technicianId: 1, createdAt: -1 });

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
