import Stripe from "stripe";
import Razorpay from "razorpay";

function cleanEnv(value) {
  if (!value || typeof value !== "string") return "";
  return value.replace(/^["']|["']$/g, "").trim();
}

const stripeSecret = cleanEnv(process.env.STRIPE_SECRET_KEY);
const stripe = stripeSecret ? new Stripe(stripeSecret) : null;

const razorpayKeyId = cleanEnv(process.env.RAZORPAY_KEY_ID);
const razorpayKeySecret = cleanEnv(process.env.RAZORPAY_KEY_SECRET);
const razorpay =
  razorpayKeyId && razorpayKeySecret
    ? new Razorpay({ key_id: razorpayKeyId, key_secret: razorpayKeySecret })
    : null;

const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");

function parsePositiveAmount(body) {
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) return null;
  return amount;
}

/** Amount is in rupees (major INR). Stripe Checkout uses smallest currency unit (paise). */
export async function createStripeCheckoutSession(req, res) {
  if (!stripe) {
    return res.status(503).json({ error: "Stripe is not configured (missing STRIPE_SECRET_KEY)." });
  }
  const amount = parsePositiveAmount(req.body);
  if (amount == null) {
    return res.status(400).json({ error: "Invalid amount." });
  }

  const { email, carName, pickupDate, returnDate, carId, bookingId } = req.body;
  const currency = (process.env.STRIPE_CURRENCY || "inr").toLowerCase();
  const unitAmount = Math.round(amount * 100);
  if (unitAmount < 50) {
    return res.status(400).json({ error: "Amount too small for checkout." });
  }

  const bookingQuery = bookingId ? `&bookingId=${encodeURIComponent(bookingId)}` : "";

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: email || undefined,
      line_items: [
        {
          price_data: {
            currency,
            product_data: {
              name: carName ? `Car rental — ${carName}` : "Car rental booking",
              description: [pickupDate, returnDate].filter(Boolean).join(" → ") || undefined,
            },
            unit_amount: unitAmount,
          },
          quantity: 1,
        },
      ],
      success_url: `${clientUrl}/payment/success?provider=stripe&session_id={CHECKOUT_SESSION_ID}${bookingQuery}`,
      cancel_url: `${clientUrl}/payment`,
      metadata: {
        carId: carId || "",
        pickupDate: pickupDate || "",
        returnDate: returnDate || "",
        bookingId: bookingId || "",
      },
    });
    if (!session.url) {
      return res.status(500).json({ error: "Stripe did not return a checkout URL." });
    }
    return res.json({ url: session.url });
  } catch (err) {
    console.error("Stripe checkout error:", err.message);
    return res.status(500).json({ error: err.message || "Stripe checkout failed." });
  }
}

export async function createRazorpayPaymentLink(req, res) {
  if (!razorpay) {
    return res.status(503).json({
      error: "Razorpay is not configured (missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET).",
    });
  }
  const amount = parsePositiveAmount(req.body);
  if (amount == null) {
    return res.status(400).json({ error: "Invalid amount." });
  }

  const { name, email, mobile, carName, pickupDate, returnDate, carId, bookingId } = req.body;
  const currency = (process.env.RAZORPAY_CURRENCY || "INR").toUpperCase();
  const amountInSubunit = Math.max(100, Math.round(amount * 100));

  const contactDigits = String(mobile || "").replace(/\D/g, "");
  const contact =
    contactDigits.length === 10
      ? `+91${contactDigits}`
      : mobile && String(mobile).startsWith("+")
        ? mobile
        : contactDigits
          ? `+${contactDigits}`
          : undefined;

  const customer = { name: name || "Customer" };
  if (email) customer.email = email;
  if (contact) customer.contact = contact;

  const bookingQuery = bookingId ? `&bookingId=${encodeURIComponent(bookingId)}` : "";

  try {
    const link = await razorpay.paymentLink.create({
      amount: amountInSubunit,
      currency,
      description: carName ? `Car rental — ${carName}` : "Car rental booking",
      customer,
      notify: { sms: false, email: !!email },
      reminder_enable: false,
      callback_url: `${clientUrl}/payment/success?provider=razorpay${bookingQuery}`,
      callback_method: "get",
      notes: {
        carId: carId || "",
        pickupDate: pickupDate || "",
        returnDate: returnDate || "",
        bookingId: bookingId || "",
      },
    });
    const url = link.short_url;
    if (!url) {
      return res.status(500).json({ error: "Razorpay did not return a payment URL." });
    }
    return res.json({ url });
  } catch (err) {
    console.error("Razorpay payment link error:", err.error || err.message);
    const msg = err.error?.description || err.message || "Razorpay payment link failed.";
    return res.status(500).json({ error: msg });
  }
}
