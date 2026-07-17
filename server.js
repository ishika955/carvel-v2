// ================================
// Environment Configuration
// ================================
require("dotenv").config();

// ================================
// External Packages
// ================================
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const session = require("express-session");
const path = require("path");

// ================================
// Internal Configurations
// ================================
const connectDB = require("./config/db");
const passport = require("./config/passport");

// ================================
// Routes
// ================================
const authRoutes = require("./routes/authRoutes");
const patientRoutes = require("./routes/patientRoutes");
const alertRoutes = require("./routes/alertRoutes");
const uploadRoutes = require("./routes/uploadRoutes");

// ================================
// Middleware
// ================================
const logger = require("./middleware/logger");
const authMiddleware = require("./middleware/authMiddleware");
const errorHandler = require("./middleware/errorHandler");

// ================================
// Services
// ================================
const { startScheduler } = require("./services/schedulerService");

// ================================
// App Initialization
// ================================
const app = express();

const PORT = process.env.PORT || 3000;

// Required when deploying behind Render / Nginx / Reverse Proxy
app.set("trust proxy", 1);

// ================================
// Security Middleware
// ================================
app.use(helmet());

app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "https://carvel.vercel.app",
    ],
    credentials: true,
  })
);

app.use(compression());

// ================================
// Body Parsers
// ================================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ================================
// Session Configuration
// ================================
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,

    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      sameSite: "lax",
    },
  })
);

// ================================
// Passport
// ================================
app.use(passport.initialize());
app.use(passport.session());

// ================================
// Custom Middleware
// ================================
app.use(logger);

// ================================
// Static Files
// ================================
app.use(express.static(path.join(__dirname, "views")));

// ================================
// Routes
// ================================
app.use("/api/auth", authRoutes);
app.use("/api/patients", authMiddleware, patientRoutes);
app.use("/api/alerts", authMiddleware, alertRoutes);
app.use("/api/upload", authMiddleware, uploadRoutes);

// ================================
// Home Route
// ================================
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "index.html"));
});

// ================================
// 404 Handler
// ================================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// ================================
// Global Error Handler
// ================================
app.use(errorHandler);

// ================================
// Server Startup
// ================================
async function startServer() {
  try {
    await connectDB();

    // Start background scheduler only after DB connection
    startScheduler();

    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error.message);
    process.exit(1);
  }
}

startServer();