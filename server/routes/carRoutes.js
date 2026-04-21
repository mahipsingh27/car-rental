import express from "express";
import { getCarById, listCars } from "../controllers/carController.js";

const carRouter = express.Router();

carRouter.get("/", listCars);
carRouter.get("/:id", getCarById);

export default carRouter;
