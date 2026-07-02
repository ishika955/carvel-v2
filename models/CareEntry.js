const mongoose = require("mongoose");

const careEntrySchema = new mongoose.Schema({
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Patient",
    required: true
  },
  patientName: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ["vitals", "medication", "appointment", "prescription"],
    required: true
  },
  loggedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  time: {
    type: String
  },
  temperature: {
    type: Number
  },
  pulse: {
    type: Number
  },
  bloodPressure: {
    type: String
  },
  oxygen: {
    type: Number
  },
  medication: {
    type: String
  },
  dosage: {
    type: String
  },
  status: {
    type: String,
    enum: ["pending", "given", "missed", "refused", "cancelled"],
    default: "pending"
  },
  doctor: {
    type: String
  },
  reason: {
    type: String
  },
  frequency: {
    type: String
  },
  prescribedBy: {
    type: String
  },
  bookedBy: {
    type: String
  },
  notes: {
    type: String,
    default: ""
  }
}, { timestamps: true });

module.exports = mongoose.model("CareEntry", careEntrySchema);
