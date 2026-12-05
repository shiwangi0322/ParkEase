
const bcrypt = require("bcryptjs");

const jwt = require("jsonwebtoken");
const pool = require("../db");

const {
  isValidEmail,
  normalizeEmail,
  normalizeLoginIdentifier,
  normalizeMobileNumber,
} = require("../utils/authValidation");

// =====================================================
// REGISTER
// =====================================================
async function register(req, res) {
  try {
    const {
      name,
      email,
      mobile_number: submittedMobileNumber,
      password,
    } = req.body;

    const normalizedName = typeof name === "string" ? name.trim() : "";
    const normalizedEmail = normalizeEmail(email);
    const mobileNumber = normalizeMobileNumber(submittedMobileNumber);

    if (
      !normalizedName ||
      !isValidEmail(normalizedEmail) ||
      !mobileNumber ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message:
          "Enter your name, a valid email, a valid mobile number and a password.",
      });
    }

    const existingUser = await pool.query(
      `SELECT email, mobile_number
       FROM users
       WHERE LOWER(email) = $1 OR mobile_number = $2
       LIMIT 1`,
      [normalizedEmail, mobileNumber]
    );

    if (existingUser.rows.length > 0) {
      if (normalizeEmail(existingUser.rows[0].email) === normalizedEmail) {
        return res.status(409).json({
          message: "Email already registered.",
        });
      }

      return res.status(409).json({
        message: "Mobile number already registered.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (name, email, mobile_number, password)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, mobile_number`,
      [normalizedName, normalizedEmail, mobileNumber, hashedPassword]
    );

    res.status(201).json({
      message: "User registered successfully",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Registration error:", error);

    if (error.code === "23505") {
      if (error.constraint?.includes("mobile_number")) {
        return res.status(409).json({
          message: "Mobile number already registered.",
        });
      }

      if (error.constraint?.includes("email")) {
        return res.status(409).json({
          message: "Email already registered.",
        });
      }

      return res.status(409).json({
        message: "An account with those details already exists.",
      });
    }

    res.status(500).json({
      message: "Registration failed. Please try again.",
    });
  }
}

// =====================================================
// LOGIN
// =====================================================
async function login(req, res) {
  // Debug logs: actual password is never printed
  console.log("LOGIN BODY FIELDS:", Object.keys(req.body || {}));
  console.log(
    "IDENTIFIER RECEIVED:",
    Boolean(req.body?.identifier || req.body?.email || req.body?.mobile_number)
  );
  console.log("PASSWORD RECEIVED:", Boolean(req.body?.password));

  try {
    const {
      identifier: submittedIdentifier,
      email,
      mobile_number: submittedMobileNumber,
      password,
    } = req.body;

    const identifier =
      submittedIdentifier ?? email ?? submittedMobileNumber;

    const normalizedIdentifier = normalizeLoginIdentifier(identifier);

    if (
      !normalizedIdentifier ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message:
          "Enter a valid email address or mobile number and your password.",
      });
    }

    const query =
      normalizedIdentifier.type === "email"
        ? `SELECT id, name, email, mobile_number, password
           FROM users
           WHERE LOWER(email) = $1
           LIMIT 1`
        : `SELECT id, name, email, mobile_number, password
           FROM users
           WHERE mobile_number = $1
           LIMIT 1`;

    const result = await pool.query(query, [
      normalizedIdentifier.value,
    ]);

    if (result.rows.length === 0) {
      return res.status(401).json({
        message: "Invalid email/mobile number or password.",
      });
    }

    const user = result.rows[0];

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid email/mobile number or password.",
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "300d",
      }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        mobile_number: user.mobile_number,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      message: "Login failed. Please try again.",
    });
  }
}

module.exports = { register, login };
