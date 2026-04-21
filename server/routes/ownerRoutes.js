import express from "express";
import { protect } from "../middleware/auth.js";
import upload from "../middleware/multer.js";
import {
  addCar,
  changeRoleToOwner,
  deleteCar,
  getMyCars,
  getOwnerBookings,
  getOwnerDashboard,
  toggleCarAvailability,
  updateBookingStatus,
} from "../controllers/ownerController.js";

const ownerRouter = express.Router();

ownerRouter.post("/change-role", protect, changeRoleToOwner);
ownerRouter.post("/cars", protect, upload.single("image"), addCar);
ownerRouter.get("/cars", protect, getMyCars);
ownerRouter.patch("/cars/:id/toggle-availability", protect, toggleCarAvailability);
ownerRouter.delete("/cars/:id", protect, deleteCar);
ownerRouter.get("/bookings", protect, getOwnerBookings);
ownerRouter.patch("/bookings/:id", protect, updateBookingStatus);
ownerRouter.get("/dashboard", protect, getOwnerDashboard);

export default ownerRouter;
