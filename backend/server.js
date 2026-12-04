
require("dotenv").config({ quiet: true });

const express = require("express");
const cors = require("cors");
const pool = require("./db");

const authRoutes = require("./routes/authRoutes");
const parkingRoutes = require("./routes/parkingRoutes");
const vehicleRoutes = require("./routes/vehicleRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const paymentRoutes = require("./routes/paymentRoutes");

const app = express();

// =====================================================
// MIDDLEWARE
// =====================================================

app.use(
  cors({
    origin: [
      "https://park-ease-ochre.vercel.app",
      "https://parkease-mumbai.netlify.app",
      "https://parkease-shiwangi.netlify.app",
      "http://localhost:5173",
    ],
    credentials: true,
  })
);
// Parse incoming JSON and form data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const PORT = Number(process.env.PORT) || 5000;

// =====================================================
// HOME
// =====================================================

app.get("/", (req, res) => {
  res.json({
    message: "ParkEase backend is running 🚗",
  });
});

// =====================================================
// DATABASE TEST
// =====================================================

app.get("/db-test", async (req, res) => {
  try {
    const result = await pool.query(
  "SELECT current_database() AS database, current_user AS db_user, NOW() AS time"
);

    res.json({
      message: "Database connected successfully",
      database: result.rows[0].database,
      user: result.rows[0].db_user,
      time: result.rows[0].time,
    });
  } catch (error) {
    console.error("Database error:", error);

    res.status(500).json({
      message: "Database connection failed",
      error: error.message,
    });
  }
});

// =====================================================
// API ROUTES
// =====================================================

app.use("/api/auth", authRoutes);
app.use("/api", parkingRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api", bookingRoutes);
app.use("/api/payment", paymentRoutes);

// =====================================================
// START SERVER
// =====================================================

app.listen(PORT, () => {
  console.log(`ParkEase server running on port ${PORT}`);
});
