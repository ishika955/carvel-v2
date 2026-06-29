const mongoose = require("mongoose");

const alertSchema = new mongoose.Schema({
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Patient"
  },
  patientName: {
    type: String,
    trim: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  type: {
    type: String,
    enum: ["warning", "emergency", "MED_MISSED", "info"],
    default: "warning"
  },
  level: {
    type: String,
    enum: ["info", "warning", "critical"],
    default: "warning"
  },
  title: {
    type: String,
    required: true,
    default: "Alert"
  },
  message: {
    type: String,
    required: true
  },
  description: {
    type: String
  },
  status: {
    type: String,
    enum: ["OPEN", "ACKNOWLEDGED", "CLOSED"],
    default: "OPEN"
  },
  read: {
    type: Boolean,
    default: false
  },
  medication: {
    type: String
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, { timestamps: true });

module.exports = mongoose.model("Alert", alertSchema);
