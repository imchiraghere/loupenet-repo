import express from "express";
import { getPricingPlans } from "../controllers/PricingController.js";

const router = express.Router();

router.get("/pricingplans", getPricingPlans);

export default router;
