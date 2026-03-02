import mongoose from "mongoose";
import bcryptjs from "bcryptjs";
import { generateReferralCode } from "../utils/generateReferCode.js";
import { normalizeArray } from "../services/helper.js";
import config from "../config/config.js";

const mediaSchema = new mongoose.Schema(
  {
    url: {
      type: String,
    //   required: true,
    },
    thumbnail: {
      type: String, // image or video thumbnail
    },
    mediaType: {
      type: String,
      enum: ["image", "video"],
    //   required: true,
    },
    duration: {
      type: Number, // seconds (only for video)
      default: 0,
    },
    size: {
      type: Number, // bytes
    },
    mimeType: {
      type: String,
    },
  },
  { timestamps: true }, // ðŸ‘ˆ adds createdAt & updatedAt
);

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      // required: true,
      trim: true,
      // minlength: 1,
      // maxlength: 50,
    },
    lastName: {
      type: String,
      // required: true,
      // trim: true,
      maxlength: 50,
    },

    // Add displayName (nickname)
    displayName: {
      type: String,
      trim: true,
      maxlength: 50,
      default: "",
    },

    email: {
      type: String,
      // required: true,
      unique: true,
      lowercase: true,
      // match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    phone: {
      type: String,
      trim: true,
      default: null,
    },

    // store country code and calling code
    callingCode: {
      type: String,
      maxlength: 5,
      default: null,
    },
    countryCode: {
      type: String,
      maxlength: 5,
      default: null,
    },

    username: {
      type: String,
      // required: true,
      // unique: true,
      // lowercase: true,
      // minlength: 3,
      // maxlength: 30,
      // match: /^[a-zA-Z0-9_-]+$/,
    },

    // Add date of birth
    dob: {
      type: Date,
      default: null,
    },

    password: {
      type: String,
      // required: true,
      minlength: 6,
      select: false,
    },
    avatar: {
      type: mediaSchema,
      default: null,
    },

    bio: {
      type: String,
      maxlength: 500,
      default: "",
    },
    website: {
      type: String,
      default: null,
    },
    location: {
      type: String,
      maxlength: 100,
      default: null,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isPrivate: {
      type: Boolean,
      default: false,
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    isAvailable: {
      type: Boolean,
      default: false,
    },
    hasSpecialBadge: {
      type: Boolean,
      default: false,
    },

    subscription: {
      isActive: {
        type: Boolean,
        default: false,
      },
      productId: {
        type: String,
        default: null,
      },
      entitlementId: {
        type: String,
        default: null,
      },
      expiresAt: {
        type: Date,
        default: null,
      },
      revenuecatId: {
        type: String,
        default: null,
      },
    },

    socialLogins: [
      {
        provider: {
          type: String,
          enum: ["google", "apple", "facebook"],
        },
        providerId: String,
      },
    ],
    followers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    following: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    blockList: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    muteList: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    mutedConversations: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Conversation",
      },
    ],
    profileSetup: {
      creativePersona: {
        type: [String], // ["Circus Artist", "Dancer"]
        default: [],
      },
      designMilestone: {
        type: [String], // ["Growth", "Excellence"]
        default: [],
      },
      purpose: {
        type: [String], // ["Connect with others", "Grow"]
        default: [],
      },
      isCompleted: {
        type: Boolean,
        default: false,
      },
    },

    skills: [
      {
        name: { type: String, required: true },
        category: { type: String, default: null }, // e.g., "Circus", "Dance"
        level: { type: Number, min: 1, max: 5, default: null }, // optional
      },
    ],

    workExperience: [
      {
        title: { type: String, required: true },
        company: { type: String, required: true },
        description: { type: String, default: "" },
        startYear: { type: Number, required: true },
        endYear: { type: Number, default: null }, // null = Present
      },
    ],

    groups: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Group",
      },
    ],

    // Main group to display as badge on profile
    mainGroup: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      default: null,
    },

    referral: {
      code: {
        type: String,
        unique: true,
        index: true,
      },
      referredBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      referralsCount: {
        type: Number,
        default: 0,
      },
    },

    socialLinks: {
      instagram: String,
      twitter: String,
      linkedin: String,
      facebook: String,
    },
    stats: {
      postsCount: { type: Number, default: 0 },
      followersCount: { type: Number, default: 0 },
      followingCount: { type: Number, default: 0 },
    },
    preferences: {
      emailNotifications: { type: Boolean, default: true },
      pushNotifications: { type: Boolean, default: true },
      allowComments: { type: Boolean, default: true },
      allowMessages: { type: Boolean, default: true },
    },
    lastLogin: Date,
    passwordResetToken: String,
    passwordResetExpiry: Date,
    emailVerificationToken: String,
    emailVerificationExpiry: Date,
    refreshTokens: [
      {
        token: String,
        createdAt: { type: Date, default: Date.now, expires: 604800 }, // 7 days
      },
    ],
    passwordResetOTP: {
      type: String,
      default: undefined,
    },
    passwordResetOTPExpiry: {
      type: Date,
      default: undefined,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// IMPORTANT: Proper indexes for performance (schema.index() is required, not schema options)
userSchema.index({ email: 1 }, { unique: true }); // Login/lookup by email
userSchema.index({ username: 1 }, { unique: true }); // Profile lookup by username
userSchema.index({ createdAt: -1 }); // User listing sorted by date
userSchema.index({ "referral.code": 1 }); // Referral code lookup

// Hash password before saving
// âœ… Hash password
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
    if (!this.password) return; // 🔥 IMPORTANT

  const salt = await bcryptjs.genSalt(10);
  this.password = await bcryptjs.hash(this.password, salt);
});

// âœ… Generate referral code
userSchema.pre("save", async function () {
  if (!this.referral?.code) {
    const base =
      this.username ||
      this.email?.split("@")[0] ||
      this.firstName ||
      "user";

    this.referral = {
      ...this.referral,
      code: generateReferralCode(base),
    };
  }
});

// âœ… Normalize profileSetup (THIS WAS THE BUG â€” NOW FIXED)
userSchema.pre("save", async function () {
  if (!this.profileSetup) return;

  this.profileSetup.creativePersona = normalizeArray(
    this.profileSetup.creativePersona,
  );
  this.profileSetup.designMilestone = normalizeArray(
    this.profileSetup.designMilestone,
  );
  this.profileSetup.purpose = normalizeArray(this.profileSetup.purpose);
});

// Method to compare passwords
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcryptjs.compare(enteredPassword, this.password);
};

// Method to get public profile
userSchema.methods.getPublicProfile = function () {
  const baseUrl =
    process.env.NODE_ENV === "production"
      ? config?.app?.BASE_URL
      : `${process.env.PROTOCOL || "http"}://${process.env.HOST || "localhost"}:${process.env.PORT}`;

  const avatar = this.avatar
    ? {
        _id: this.avatar._id,
        url: this.avatar.url
          ? this.avatar.url.startsWith("http")
            ? this.avatar.url
            : `${baseUrl}${this.avatar.url}`
          : null,
        thumbnail: this.avatar.thumbnail
          ? this.avatar.thumbnail.startsWith("http")
            ? this.avatar.thumbnail
            : `${baseUrl}${this.avatar.thumbnail}`
          : null,
        mediaType: this.avatar.mediaType,
        duration: this.avatar.duration,
        size: this.avatar.size,
        mimeType: this.avatar.mimeType,
        createdAt: this.avatar.createdAt,
        updatedAt: this.avatar.updatedAt,
      }
    : null;

  return {
    id: this._id,
    firstName: this.firstName,
    lastName: this.lastName,
    displayName: this.displayName,
    username: this.username,
    email: this.email,
    avatar,
    bio: this.bio,
    website: this.website,
    location: this.location,
    callingCode: this.callingCode,
    countryCode: this.countryCode,
    phone: this.phone,
    dob: this.dob,
    profileSetup: this.profileSetup,
    socialLinks: this.socialLinks,
    socialLogins: this.socialLogins,
    referral: this.referral,
    isVerified: this.isVerified,
    isPrivate: this.isPrivate,
    isAvailable: this.isAvailable,
    hasSpecialBadge: this.hasSpecialBadge,
    mainGroup: this.mainGroup,
    stats: this.stats,
    skills: this.skills,
    workExperience: this.workExperience,
    isDeleted: this.isDeleted,
    createdAt: this.createdAt,
  };
};

const User = mongoose.model("User", userSchema);
export default User;
