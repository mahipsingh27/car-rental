import express from "express";
import { protect } from "../middleware/auth.js";
import {
  confirmBookingAfterPayment,
  createBooking,
  getMyBookings,
} from "../controllers/bookingController.js";

const bookingRouter = express.Router();

bookingRouter.post("/", protect, createBooking);
bookingRouter.get("/my", protect, getMyBookings);
bookingRouter.post("/confirm-payment", protect, confirmBookingAfterPayment);

export default bookingRouter;
