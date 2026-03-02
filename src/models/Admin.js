import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },

    email: { type: String, required: true, unique: true },

    password: { type: String, required: true },

    role: {
      type: String,
      enum: ["superadmin", "admin", "moderator"],
      default: "admin",
    },

    status: {
      type: String,
      enum: ["active", "disabled"],
      default: "active",
    },

    permissions: {
      manageUsers: { type: Boolean, default: true },
      manageReports: { type: Boolean, default: true },
      manageTickets: { type: Boolean, default: true },
      manageMedia: { type: Boolean, default: true },
      manageAdmins: { type: Boolean, default: false },
    },
    lastLogin: Date,
  },
  {
    timestamps: true,
  }
);

adminSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
  // next();
});

adminSchema.methods.comparePassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

adminSchema.methods.getPublicProfile = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    status: this.status,
    permissions: this.permissions,
    lastLogin: this.lastLogin,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};
const Admin = mongoose.model("Admin", adminSchema);
export default Admin;
