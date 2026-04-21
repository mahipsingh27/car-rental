import jwt from "jsonwebtoken";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import User from "../models/User.js";
import Car from "../models/Car.js";

function clean(value) {
  if (value == null) return "";
  return String(value).replace(/^["']|["']$/g, "").trim();
}

function normEmail(value) {
  return clean(value).toLowerCase();
}

export const adminLogin = async (req, res) => {
  try {
    const email = normEmail(req.body?.email);
    const password = clean(req.body?.password);
    const adminEmail = normEmail(process.env.ADMIN_EMAIL);
    const adminPassword = clean(process.env.ADMIN_PASSWORD);

    if (!adminEmail || !adminPassword) {
      return res.json({
        success: false,
        message: "Admin login is not configured (set ADMIN_EMAIL and ADMIN_PASSWORD in server .env).",
      });
    }

    if (!email || !password || email !== adminEmail || password !== adminPassword) {
      return res.json({ success: false, message: "Invalid admin email or password." });
    }

    const token = jwt.sign(
      { admin: true, adminEmail },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );
    res.json({ success: true, token });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const adminMe = async (req, res) => {
  res.json({ success: true, admin: true });
};

/** Mongo user that owns admin-created listings (for bookings / owner queries). */
async function resolveFleetOwnerId() {
  const explicit = clean(process.env.ADMIN_FLEET_OWNER_ID);
  if (explicit && mongoose.Types.ObjectId.isValid(explicit)) {
    const u = await User.findById(explicit).select("_id");
    if (u) return u._id;
  }
  const adminEmail = normEmail(process.env.ADMIN_EMAIL);
  if (adminEmail) {
    const u = await User.findOne({ email: adminEmail }).select("_id");
    if (u) return u._id;
  }
  const u = await User.findOne({ role: "owner" }).sort({ createdAt: 1 }).select("_id");
  if (u) return u._id;
  return null;
}

export const adminListCars = async (req, res) => {
  try {
    const cars = await Car.find({}).sort({ createdAt: -1 }).lean();
    res.json({ success: true, cars });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const adminAddCar = async (req, res) => {
  try {
    if (!req.file) {
      return res.json({ success: false, message: "Car image is required" });
    }
    const ownerId = await resolveFleetOwnerId();
    if (!ownerId) {
      return res.json({
        success: false,
        message:
          "No fleet owner user found. Register a user in the app, use Become owner, or set ADMIN_FLEET_OWNER_ID in server .env to a MongoDB user id.",
      });
    }
    let carPayload;
    try {
      carPayload = JSON.parse(req.body.carData);
    } catch {
      return res.json({ success: false, message: "Invalid car data" });
    }

    const {
      brand,
      model,
      year,
      category,
      transmission,
      fuel_type,
      seating_capacity,
      location,
      description,
      pricePerDay,
    } = carPayload;

    if (!brand || !model || !category || !transmission || !fuel_type || !location || !description) {
      return res.json({ success: false, message: "Fill all required car fields" });
    }

    const imagePath = `/uploads/${req.file.filename}`;

    const car = await Car.create({
      owner: ownerId,
      brand,
      model,
      image: imagePath,
      year: Number(year) || new Date().getFullYear(),
      category,
      seating_capacity: Number(seating_capacity) || 4,
      fuel_type,
      transmission,
      pricePerDay: Number(pricePerDay) || 0,
      location,
      description,
      isAvailable: true,
    });

    res.json({ success: true, car });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const adminDeleteCar = async (req, res) => {
  try {
    const car = await Car.findById(req.params.id);
    if (!car) {
      return res.json({ success: false, message: "Car not found" });
    }
    const rel = car.image?.replace(/^\//, "") || "";
    const abs = path.join(process.cwd(), rel);
    if (rel.startsWith("uploads/") && fs.existsSync(abs)) {
      fs.unlinkSync(abs);
    }
    await Car.deleteOne({ _id: car._id });
    res.json({ success: true, message: "Car removed" });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};
