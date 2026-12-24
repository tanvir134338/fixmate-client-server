import mongoose from "mongoose";
import stripe from "../config/stripe.js";
import Booking from "../models/booking.model.js";
import Payment from "../models/payment.model.js";

// Create Stripe Checkout Session
export const createCheckoutSession = async (req, res) => {
  try {
    const { bookingId } = req.body;

    if (!mongoose.isValidObjectId(bookingId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      customerId: req.user.id,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found or access denied.",
      });
    }

    if (booking.status !== "completed") {
      return res.status(400).json({
        success: false,
        message: "Payment is only allowed for completed bookings.",
      });
    }

    if (booking.paymentStatus === "paid") {
      return res.status(400).json({
        success: false,
        message: "This booking has already been paid.",
      });
    }

    if (!Number.isFinite(booking.finalAmount) || booking.finalAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking payment amount.",
      });
    }

    const existingPayment = await Payment.findOne({
      bookingId: booking._id,
      status: "pending",
    });

    if (existingPayment) {
      return res.status(409).json({
        success: false,
        message: "A payment session already exists for this booking.",
      });
    }

    const amountInCents = Math.round(booking.finalAmount * 100);

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",

      payment_method_types: ["card"],

      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: booking.serviceTitle,
              description: `FixMate service booking: ${booking._id}`,
            },
            unit_amount: amountInCents,
          },
          quantity: 1,
        },
      ],

      customer_email: booking.customerEmail,

      metadata: {
        bookingId: booking._id.toString(),
        customerId: req.user.id,
      },

      success_url: `${process.env.CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,

      cancel_url: `${process.env.CLIENT_URL}/payment/cancel`,
    });

    await Payment.create({
      bookingId: booking._id,
      customerId: req.user.id,
      amount: booking.finalAmount,
      currency: "usd",
      checkoutSessionId: checkoutSession.id,
      status: "pending",
    });

    return res.status(200).json({
      success: true,
      message: "Checkout session created successfully.",
      checkoutUrl: checkoutSession.url,
    });
  } catch (error) {
    console.error("Create checkout session error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create checkout session.",
    });
  }
};
