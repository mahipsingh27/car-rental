import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Car from "../models/Car.js";
import Stripe from "stripe";

function cleanEnv(value) {
  if (!value || typeof value !== "string") return "";
  return value.replace(/^["']|["']$/g, "").trim();
}

const stripeSecret = cleanEnv(process.env.STRIPE_SECRET_KEY);
const stripe = stripeSecret ? new Stripe(stripeSecret) : null;

function rentalDays(pickup, ret) {
  const diffMs = ret - pickup;
  return Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
}

export const createBooking = async (req, res) => {
  try {
    const { carId, pickupDate, returnDate, paymentMethod } = req.body;
    if (!carId || !pickupDate || !returnDate || !paymentMethod) {
      return res.json({ success: false, message: "Missing required fields" });
    }
    if (!["cod", "stripe", "razorpay"].includes(paymentMethod)) {
      return res.json({ success: false, message: "Invalid payment method" });
    }
    if (!mongoose.isValidObjectId(String(carId))) {
      return res.json({ success: false, message: "Invalid car id" });
    }
    const car = await Car.findById(carId);
    const listed =
      car &&
      car.isAvailable !== false &&
      car.isAvaliable !== false;
    if (!listed) {
      return res.json({ success: false, message: "Car not available" });
    }
    const pickup = new Date(pickupDate);
    const ret = new Date(returnDate);
    if (Number.isNaN(pickup.getTime()) || Number.isNaN(ret.getTime()) || ret < pickup) {
      return res.json({ success: false, message: "Invalid rental dates" });
    }
    const days = rentalDays(pickup, ret);
    const totalPrice = Number(car.pricePerDay) * days;

    const status = paymentMethod === "cod" ? "confirmed" : "pending_payment";

    const booking = await Booking.create({
      user: req.user._id,
      car: car._id,
      pickupDate: pickup,
      returnDate: ret,
      totalPrice,
      paymentMethod,
      status,
    });

    const populated = await Booking.findById(booking._id).populate("car").lean();
    res.json({ success: true, booking: populated });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate("car")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, bookings });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const confirmBookingAfterPayment = async (req, res) => {
  try {
    const { bookingId, provider, sessionId, razorpay_payment_id, razorpay_payment_link_status } = req.body;
    if (!bookingId || !mongoose.isValidObjectId(bookingId)) {
      return res.json({ success: false, message: "Invalid booking" });
    }
    const booking = await Booking.findOne({ _id: bookingId, user: req.user._id });
    if (!booking) {
      return res.json({ success: false, message: "Booking not found" });
    }
    if (booking.status === "confirmed") {
      return res.json({ success: true, booking, message: "Already confirmed" });
    }

    if (provider === "stripe") {
      if (!stripe || !sessionId) {
        return res.json({ success: false, message: "Cannot verify Stripe payment" });
      }
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.payment_status !== "paid") {
        return res.json({ success: false, message: "Payment not completed" });
      }
      const metaBid = session.metadata?.bookingId;
      if (!metaBid || String(metaBid) !== String(bookingId)) {
        return res.json({ success: false, message: "Session does not match this booking" });
      }
    } else if (provider === "razorpay") {
      const paid =
        !!razorpay_payment_id ||
        String(razorpay_payment_link_status || "").toLowerCase() === "paid";
      if (!paid) {
        return res.json({ success: false, message: "Razorpay payment was not completed" });
      }
    } else {
      return res.json({ success: false, message: "Invalid provider" });
    }

    booking.status = "confirmed";
    await booking.save();
    const populated = await Booking.findById(booking._id).populate("car").lean();
    res.json({ success: true, booking: populated });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};
