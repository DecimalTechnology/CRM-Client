const mongoose = require("mongoose");

const leadSchema = new mongoose.Schema(
  {
    salutation: {
      type: String,
      default: "-None-",
      enum: ["-None-", "Mr.", "Mrs.", "Ms.", "Dr.", "Prof."],
    },
    firstName: {
      type: String,
      trim: true,
      default: "",
    },
    lastName: {
      type: String,
      required: [true, "Last Name is required"],
      trim: true,
    },
    name: {
      type: String,
      trim: true,
    },
    company: {
      type: String,
      required: [true, "Company is required"],
      trim: true,
    },
    companyDesignation: {
      type: String,
      trim: true,
      default: "",
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    mobile: {
      type: String,
      trim: true,
      default: "",
    },
    industry: {
      type: String,
      required: [true, "Industry is required"],
      default: "-None-",
    },
    leadSource: {
      type: String,
      default: "-None-",
    },
    leadStatus: {
      type: String,
      required: [true, "Lead Status is required"],
      default: "Not Reachable",
    },
    rating: {
      type: String,
      default: "-None-",
    },
    website: {
      type: String,
      trim: true,
      default: "",
    },
    emailOptOut: {
      type: Boolean,
      default: false,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    socialLeadId: {
      type: String,
      trim: true,
      default: "",
    },
    // The assigned admin who owns the lead (recipient becomes the owner)
    leadOwner: {
      type: String,
      required: [true, "Lead Owner is required"],
      trim: true,
      default: "Super Admin",
    },
    leadOwnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    // The admin who originally created the lead
    createdBy: {
      type: String,
      required: [true, "Created By is required"],
      default: "Super Admin",
    },
    createdById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

// Automatically assemble full name before save if not explicitly provided
leadSchema.pre("save", function (next) {
  if (!this.name) {
    const sal = this.salutation && this.salutation !== "-None-" ? `${this.salutation} ` : "";
    const first = this.firstName ? `${this.firstName.trim()} ` : "";
    this.name = `${sal}${first}${this.lastName}`.trim();
  }
  next();
});

module.exports = mongoose.models.Lead || mongoose.model("Lead", leadSchema);
