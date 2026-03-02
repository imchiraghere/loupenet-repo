import { asyncHandler } from "../middleware/errorHandler.js";
import PricingPlan from "../models/PricingPlan.js";

export const getPricingPlans = asyncHandler(async (req, res) => {
  //   await PricingPlan.insertMany([
  //     {
  //       name: "Monthly",
  //       price: 9.99,
  //       durationInDays: 30,
  //     },
  //     {
  //       name: "3 Months",
  //       price: 24.99,
  //       durationInDays: 90,
  //       isPopular: true,
  //     },
  //     {
  //       name: "Yearly",
  //       price: 99.99,
  //       durationInDays: 365,
  //     },
  //   ]);

  const plans = await PricingPlan.find({ isActive: true }).sort({
    durationInDays: 1,
  });

  res.status(200).json({
    success: true,
    data: plans,
  });
});

export default {
  getPricingPlans,
};
