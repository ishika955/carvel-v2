const Patient = require("../models/Patient");
const CareEntry = require("../models/CareEntry");
const User = require("../models/User");
const mongoose = require("mongoose");

const { sendAlert } = require("../services/emailService");

function serializeCareEntry(entry) {
  if (!entry) return entry;
  const obj = entry.toObject ? entry.toObject() : entry;
  return {
    ...obj,
    id: obj.id || obj._id?.toString(),
  };
}

function careEntryFields(body) {
  const fields = [
    "patient",
    "patientName",
    "type",
    "date",
    "time",
    "temperature",
    "pulse",
    "bloodPressure",
    "oxygen",
    "medication",
    "dosage",
    "status",
    "doctor",
    "reason",
    "frequency",
    "prescribedBy",
    "bookedBy",
    "notes",
  ];

  return fields.reduce((entry, field) => {
    if (body[field] !== undefined) entry[field] = body[field];
    return entry;
  }, {});
}

async function findOrCreatePatient(patientName, req) {
  const update = {
    $setOnInsert: {
      name: patientName,
      loggedBy: req.user.username,
    },
  };

  if (req.body.age !== undefined) {
    update.$set = { age: req.body.age };
  }

  return Patient.findOneAndUpdate(
    { name: patientName },
    update,
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
}

// GET ALL PATIENTS
exports.getPatients = async (req, res, next) => {
  try {
    const age = parseInt(req.query.age);

    const query = {};

    if (req.user && req.user.role === "caretaker") {
      query.loggedBy = req.user.userId;
    }

    let careEntries = await CareEntry.find(query).lean();

    if (!isNaN(age)) {
      const patients = await Patient.find({ age }).select("_id").lean();
      const patientIds = new Set(patients.map((p) => p._id.toString()));
      careEntries = careEntries.filter((entry) =>
        entry.patient && patientIds.has(entry.patient.toString())
      );
    }

    res.status(200).json({
      success: true,
      data: careEntries.map(serializeCareEntry),
    });
  } catch (err) {
    next(err);
  }
};

// GET TIMETABLE
exports.getTimetable = async (req, res, next) => {
  try {
    let patient = null;

    if (req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      patient = await Patient.findById(req.params.id);
    } else {
      patient = await Patient.findOne({ name: req.params.id });
    }

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    res.json({
      success: true,
      data: patient.medicineTimetable || {},
    });
  } catch (err) {
    next(err);
  }
};

// UPDATE TIMETABLE
exports.updateTimetable = async (req, res, next) => {
  try {
    let patient = null;

    if (req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      patient = await Patient.findByIdAndUpdate(
        req.params.id,
        { medicineTimetable: req.body.timetable },
        { new: true }
      );
    } else {
      patient = await Patient.findOneAndUpdate(
        { name: req.params.id },
        { medicineTimetable: req.body.timetable },
        { new: true, upsert: true }
      );
    }

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    res.json({
      success: true,
      data: patient.medicineTimetable,
    });
  } catch (err) {
    next(err);
  }
};

// CREATE PATIENT
exports.createPatient = async (req, res, next) => {
  try {
    const patientName = (req.body.patientName || req.body.name || "").trim();

    if (!patientName) {
      return res.status(400).json({
        success: false,
        message: "Patient name is required",
      });
    }

    const patient = await findOrCreatePatient(patientName, req);

    const newEntry = await CareEntry.create({
      ...careEntryFields(req.body),
      patient: patient._id,
      patientName,
      loggedBy: req.user.userId,
      date: req.body.date || new Date(),
    });

    res.json({
      success: true,
      data: serializeCareEntry(newEntry),
    });
  } catch (err) {
    console.error("POST ERROR:", err);

    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// UPDATE PATIENT
exports.updatePatient = async (req, res, next) => {
  try {
    const id = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    const existingEntry = await CareEntry.findById(id);

    if (!existingEntry) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    const patientName = (req.body.patientName || req.body.name || existingEntry.patientName).trim();
    const patient = await findOrCreatePatient(patientName, req);

    const updatedEntry = await CareEntry.findByIdAndUpdate(
      id,
      {
        ...careEntryFields(req.body),
        patient: patient._id,
        patientName,
      },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      data: serializeCareEntry(updatedEntry),
    });
  } catch (err) {
    next(err);
  }
};

// DELETE PATIENT
exports.deletePatient = async (req, res, next) => {
  try {
    const id = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    const deletedEntry = await CareEntry.findByIdAndDelete(id);

    if (!deletedEntry) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Patient deleted",
    });
  } catch (err) {
    next(err);
  }
};
