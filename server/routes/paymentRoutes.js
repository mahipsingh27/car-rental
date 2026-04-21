import express from "express";
import { createStripeCheckoutSession, createRazorpayPaymentLink } from "../controllers/paymentController.js";

const paymentRouter = express.Router();

paymentRouter.post("/stripe/create-checkout-session", createStripeCheckoutSession);
paymentRouter.post("/razorpay/create-payment-link", createRazorpayPaymentLink);

export default paymentRouter;
