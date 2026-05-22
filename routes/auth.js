const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

/* ────────────────────────────────────────────
   POST /api/signup
   Body: { name, password, location }
──────────────────────────────────────────── */
router.post("/signup", async (req, res) => {
  const supabase = req.app.locals.supabase;
  const { name, password, location } = req.body;

  if (!name || !password || !location) {
    return res.status(400).json({ message: "Name, password and location are required." });
  }

  try {
    // 1. Check if user already exists
    const { data: existing } = await supabase
      .from("users")
      .select("id")
      .eq("name", name)
      .maybeSingle();

    if (existing) {
      return res.status(409).json({ message: "User already exists." });
    }

    // 2. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 3. Insert new user
    const { data: newUser, error } = await supabase
      .from("users")
      .insert({
        name,
        password: hashedPassword,
        location,
      })
      .select("id, name, location")
      .single();

    if (error) throw error;

    // 4. Sign JWT
    const token = jwt.sign(
      { id: newUser.id, name: newUser.name },
      process.env.JWT_SECRET || "dev-secret",
      { expiresIn: "7d" }
    );

    return res.status(201).json({
      message: "Signup successful!",
      user: newUser,
      token,
    });

  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ message: "Server error during signup." });
  }
});

/* ────────────────────────────────────────────
   POST /api/login
   Body: { name, password }
──────────────────────────────────────────── */
router.post("/login", async (req, res) => {
  const supabase = req.app.locals.supabase;
  const { name, password } = req.body;

  if (!name || !password) {
    return res.status(400).json({ message: "Name and password are required." });
  }

  try {
    // 1. Find user by name
    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("name", name)
      .maybeSingle();

    if (error) throw error;

    if (!user) {
      return res.status(400).json({ message: "Invalid name or password." });
    }

    // 2. Compare password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: "Invalid name or password." });
    }

    // 3. Sign JWT
    const token = jwt.sign(
      { id: user.id, name: user.name },
      process.env.JWT_SECRET || "dev-secret",
      { expiresIn: "1h" }
    );

    return res.status(200).json({
      message: "Login successful!",
      user: { id: user.id, name: user.name, location: user.location },
      token,
    });

  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error during login." });
  }
});

module.exports = router;
