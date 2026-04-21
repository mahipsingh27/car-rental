import fs from "fs";
import path from "path";
import User from "../models/User.js";
import Car from "../models/Car.js";
import Booking from "../models/Booking.js";

export const changeRoleToOwner = async (req, res) => {
  try {
    const { _id } = req.user;
    await User.findByIdAndUpdate(_id, { role: "owner" });
    const user = await User.findById(_id).select("-password");
    res.json({
      success: true,
      message: "Now you can list cars",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        image: user.image,
      },
    });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const addCar = async (req, res) => {
  try {
    const { _id } = req.user;
    if (req.user.role !== "owner") {
      return res.json({ success: false, message: "Become an owner first (change role)." });
    }
    if (!req.file) {
      return res.json({ success: false, message: "Car image is required" });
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
      owner: _id,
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

export const getMyCars = async (req, res) => {
  try {
    if (req.user.role !== "owner") {
      return res.json({ success: false, message: "Owner access only" });
    }
    const cars = await Car.find({ owner: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, cars });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const toggleCarAvailability = async (req, res) => {
  try {
    if (req.user.role !== "owner") {
      return res.json({ success: false, message: "Owner access only" });
    }
    const car = await Car.findOne({ _id: req.params.id, owner: req.user._id });
    if (!car) {
      return res.json({ success: false, message: "Car not found" });
    }
    car.isAvailable = !car.isAvailable;
    await car.save();
    res.json({ success: true, car });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const deleteCar = async (req, res) => {
  try {
    if (req.user.role !== "owner") {
      return res.json({ success: false, message: "Owner access only" });
    }
    const car = await Car.findOne({ _id: req.params.id, owner: req.user._id });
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

export const getOwnerBookings = async (req, res) => {
  try {
    if (req.user.role !== "owner") {
      return res.json({ success: false, message: "Owner access only" });
    }
    const cars = await Car.find({ owner: req.user._id }).select("_id").lean();
    const carIds = cars.map((c) => c._id);
    const bookings = await Booking.find({ car: { $in: carIds } })
      .populate("car")
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, bookings });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const updateBookingStatus = async (req, res) => {
  try {
    if (req.user.role !== "owner") {
      return res.json({ success: false, message: "Owner access only" });
    }
    const { status } = req.body;
    if (!["pending_payment", "confirmed", "cancelled"].includes(status)) {
      return res.json({ success: false, message: "Invalid status" });
    }
    const cars = await Car.find({ owner: req.user._id }).select("_id").lean();
    const carIds = cars.map((c) => c._id);
    const booking = await Booking.findOne({ _id: req.params.id, car: { $in: carIds } });
    if (!booking) {
      return res.json({ success: false, message: "Booking not found" });
    }
    booking.status = status;
    await booking.save();
    const populated = await Booking.findById(booking._id).populate("car").populate("user", "name email").lean();
    res.json({ success: true, booking: populated });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

export const getOwnerDashboard = async (req, res) => {
  try {
    if (req.user.role !== "owner") {
      return res.json({ success: false, message: "Owner access only" });
    }
    const cars = await Car.find({ owner: req.user._id }).select("_id").lean();
    const carIds = cars.map((c) => c._id);
    const totalCars = carIds.length;

    const bookings = await Booking.find({ car: { $in: carIds } }).lean();
    const totalBookings = bookings.length;
    const pendingBookings = bookings.filter((b) => b.status === "pending_payment").length;
    const completedBookings = bookings.filter((b) => b.status === "confirmed").length;

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthlyRevenue = bookings
      .filter((b) => b.status === "confirmed" && new Date(b.createdAt) >= monthStart)
      .reduce((sum, b) => sum + (b.totalPrice || 0), 0);

    const recentBookings = await Booking.find({ car: { $in: carIds } })
      .populate("car")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    res.json({
      success: true,
      data: {
        totalCars,
        totalBookings,
        pendingBookings,
        completedBookings,
        monthlyRevenue,
        recentBookings,
      },
    });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};
