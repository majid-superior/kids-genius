import prisma from "../lib/prisma.js";
import {
  normalizeEmail,
  hashPassword,
  verifyPassword,
  signToken,
  SOLE_ADMIN_EMAIL,
} from "../lib/auth.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const register = async (req, res, next) => {
  try {
    if (req.body?.role && String(req.body.role).toUpperCase() !== "USER") {
      return res.status(403).json({
        success: false,
        message:
          "Admin registration is not allowed. Portal registration is for User accounts only.",
      });
    }

    const name = String(req.body?.name || "").trim();
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password || "");

    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({
        success: false,
        message: "Full name must be between 2 and 80 characters.",
      });
    }

    if (!EMAIL_REGEX.test(email) || email.length > 160) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    if (email === SOLE_ADMIN_EMAIL) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    if (password.length < 6 || password.length > 128) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long.",
      });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash: hashPassword(password),
        role: "USER",
        isActive: true,
        lastLoginAt: new Date(),
      },
      select: {
        email: true,
        name: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });

    const token = signToken({ email: user.email, role: user.role });

    return res.status(201).json({
      success: true,
      data: { token, user },
    });
  } catch (error) {
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password || "");

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const userRecord = await prisma.user.findUnique({
      where: { email },
    });

    if (!userRecord || !verifyPassword(password, userRecord.passwordHash)) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (!userRecord.isActive) {
      return res.status(403).json({
        success: false,
        message:
          "Your account is currently deactivated. Please contact the administrator.",
      });
    }

    const now = new Date();
    await prisma.user.update({
      where: { email: userRecord.email },
      data: { lastLoginAt: now },
    });

    const user = {
      email: userRecord.email,
      name: userRecord.name,
      role: userRecord.role,
      isActive: userRecord.isActive,
      lastLoginAt: now,
      createdAt: userRecord.createdAt,
    };

    const token = signToken({ email: user.email, role: user.role });

    return res.status(200).json({
      success: true,
      data: { token, user },
    });
  } catch (error) {
    return next(error);
  }
};

export const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    data: { user: req.user },
  });
};
