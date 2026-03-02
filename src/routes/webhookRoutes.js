import express from "express";
import logger from "../utils/logger.js";
import User from "../models/User.js";

const router = express.Router();

// RevenueCat Webhook
router.post("/revenuecat", async (req, res) => {
  try {
    const event = req.body;

    // Log the event
    logger.info("RevenueCat Webhook received:", event);

    // Verify the webhook (RevenueCat sends a signature, but for simplicity, assume it's valid)
    // In production, verify the signature using the shared secret from RevenueCat dashboard

    const { type, app_user_id, product_id, entitlement_id, expiration_at_ms } = event;

    // Find user by revenuecatId or _id
    const user = await User.findOne({
      $or: [
        { 'subscription.revenuecatId': app_user_id },
        { _id: app_user_id }
      ]
    });

    if (!user) {
      logger.warn(`User not found for app_user_id: ${app_user_id}`);
      return res.status(200).json({ success: true }); // Still respond OK
    }

    // Handle different event types
    switch (type) {
      case "INITIAL_PURCHASE":
        // User made initial purchase
        user.subscription.isActive = true;
        user.subscription.productId = product_id;
        user.subscription.entitlementId = entitlement_id;
        user.subscription.revenuecatId = app_user_id;
        if (expiration_at_ms) {
          user.subscription.expiresAt = new Date(expiration_at_ms);
        }
        await user.save();
        console.log(`User ${user._id} purchased ${product_id}`);
        break;
      case "RENEWAL":
        // Subscription renewed
        user.subscription.isActive = true;
        user.subscription.expiresAt = new Date(expiration_at_ms);
        await user.save();
        console.log(`User ${user._id} renewed ${product_id}`);
        break;
      case "CANCEL":
        // Subscription cancelled - keep active until expires
        console.log(`User ${user._id} cancelled ${product_id}`);
        break;
      case "UNCANCEL":
        // Subscription uncancelled
        console.log(`User ${user._id} uncancelled ${product_id}`);
        break;
      case "EXPIRED":
        // Subscription expired
        user.subscription.isActive = false;
        user.subscription.expiresAt = null;
        await user.save();
        console.log(`User ${user._id} subscription expired`);
        break;
      default:
        console.log(`Unhandled event type: ${type}`);
    }

    // Respond to RevenueCat
    res.status(200).json({ success: true });
  } catch (error) {
    logger.error("Webhook error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;