// models/PricingPlan.js
import mongoose from "mongoose";

const pricingPlanSchema = new mongoose.Schema(
  {
    name: String, // Monthly / Quarterly / Yearly
    price: Number,
    durationInDays: Number,
    isPopular: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model("PricingPlan", pricingPlanSchema);
