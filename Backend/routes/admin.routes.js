import express from "express";
import bcrypt from "bcrypt";
import { db } from "../db.js";

const router = express.Router();

/* ================= ADMIN LOGIN ================= */
router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.json({
      success: false,
      message: "Username and password required"
    });
  }

  try {
    const [rows] = await db.query(
      `SELECT admin_id, password_hash
       FROM admins
       WHERE username = ? AND is_active = 1`,
      [username]
    );

    if (rows.length === 0) {
      return res.json({
        success: false,
        message: "Invalid username or password"
      });
    }

    const match = await bcrypt.compare(password, rows[0].password_hash);

    if (!match) {
      return res.json({
        success: false,
        message: "Invalid username or password"
      });
    }

    res.json({
      success: true,
      message: "Admin login successful"
    });

  } catch (err) {
    console.error("Admin login error:", err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

export default router;
