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
    });

    if (existingPayment) {
      return res.status(400).json({
        success: false,
        message: "Payment already exists for this booking.",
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
        customerEmail: booking.customerEmail,
      },

      success_url: `${process.env.CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,

      cancel_url: `${process.env.CLIENT_URL}/payment/cancel`,
    });

    // Do not save Payment here.
    // Payment will be saved after Stripe verification.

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

// Verify Stripe Checkout Session and save payment
export const verifyCheckoutSession = async (req, res) => {
  let mongoSession;

  try {
    const { session_id: sessionId } = req.query;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: "Stripe session ID is required.",
      });
    }

    // Retrieve payment session from Stripe
    const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId);

    if (checkoutSession.payment_status !== "paid") {
      return res.status(400).json({
        success: false,
        message: "Payment has not been completed.",
      });
    }

    const bookingId = checkoutSession.metadata?.bookingId;
    const customerEmail = checkoutSession.metadata?.customerEmail;

    if (
      !bookingId ||
      !mongoose.isValidObjectId(bookingId) ||
      !customerEmail ||
      customerEmail.toLowerCase() !== req.user.email.toLowerCase()
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment session information.",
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
        message: "This booking is not eligible for payment.",
      });
    }

    // Verify amount and currency against database
    const expectedAmount = Math.round(booking.finalAmount * 100);

    if (
      checkoutSession.amount_total !== expectedAmount ||
      checkoutSession.currency !== "usd"
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment amount verification failed.",
      });
    }

    const transactionId =
      typeof checkoutSession.payment_intent === "string"
        ? checkoutSession.payment_intent
        : checkoutSession.payment_intent?.id;

    if (!transactionId) {
      return res.status(400).json({
        success: false,
        message: "Stripe transaction ID not found.",
      });
    }

    // Use a MongoDB transaction to prevent duplicate records
    mongoSession = await mongoose.startSession();

    let savedPayment;

    await mongoSession.withTransaction(async () => {
      const existingPayment = await Payment.findOne({
        bookingId: booking._id,
      }).session(mongoSession);

      // Allow the same successful payment to be verified again
      if (existingPayment) {
        if (existingPayment.stripeSessionId !== sessionId) {
          throw new Error(
            "A different payment already exists for this booking.",
          );
        }

        savedPayment = existingPayment;
        return;
      }

      // Update booking only if it is still unpaid
      const updatedBooking = await Booking.findOneAndUpdate(
        {
          _id: booking._id,
          customerId: req.user.id,
          status: "completed",
          paymentStatus: "unpaid",
        },
        {
          $set: {
            paymentStatus: "paid",
          },
        },
        {
          new: true,
          session: mongoSession,
        },
      );

      if (!updatedBooking) {
        throw new Error("Booking is already paid or is no longer eligible.");
      }

      const payments = await Payment.create(
        [
          {
            bookingId: updatedBooking._id,

            customerId: updatedBooking.customerId,
            customerName: updatedBooking.customerName,
            customerEmail: updatedBooking.customerEmail,

            technicianId: updatedBooking.technicianId,
            technicianName: updatedBooking.technicianName,
            technicianEmail: updatedBooking.technicianEmail,

            serviceTitle: updatedBooking.serviceTitle,

            amount: updatedBooking.finalAmount,
            currency: "usd",

            transactionId,
            stripeSessionId: sessionId,

            paymentStatus: "paid",
            paidAt: new Date(),
          },
        ],
        {
          session: mongoSession,
        },
      );

      savedPayment = payments[0];
    });

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully.",
      data: {
        amount: savedPayment.amount,
        currency: savedPayment.currency,
        transactionId: savedPayment.transactionId,
        paymentStatus: savedPayment.paymentStatus,
        serviceTitle: savedPayment.serviceTitle,
        paidAt: savedPayment.paidAt,
      },
    });
  } catch (error) {
    console.error("Verify checkout session error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to verify payment.",
    });
  } finally {
    if (mongoSession) {
      await mongoSession.endSession();
    }
  }
};
