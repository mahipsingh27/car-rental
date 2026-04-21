import express from "express";
import upload from "../middleware/multer.js";
import {
  adminAddCar,
  adminDeleteCar,
  adminListCars,
  adminLogin,
  adminMe,
} from "../controllers/adminController.js";
import { adminProtect } from "../middleware/adminAuth.js";

const adminRouter = express.Router();

adminRouter.post("/login", adminLogin);
adminRouter.get("/me", adminProtect, adminMe);
adminRouter.get("/cars", adminProtect, adminListCars);
adminRouter.post("/cars", adminProtect, upload.single("image"), adminAddCar);
adminRouter.delete("/cars/:id", adminProtect, adminDeleteCar);

export default adminRouter;
