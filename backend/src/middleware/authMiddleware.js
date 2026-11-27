import prisma from "../lib/prisma.js";
import { verifyToken, SOLE_ADMIN_EMAIL } from "../lib/auth.js";

export const requireAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please sign in.",
      });
    }

    const token = authHeader.slice(7).trim();
    const decoded = verifyToken(token);
    if (!decoded?.sub) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired session. Please sign in again.",
      });
    }

    const user = await prisma.user.findUnique({
      where: { email: decoded.sub },
      select: {
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Account not found. Please sign in again.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message:
          "Your account is currently deactivated. Please contact the administrator.",
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

export const requireAdmin = (req, res, next) => {
  if (
    !req.user ||
    req.user.role !== "ADMIN" ||
    req.user.email !== SOLE_ADMIN_EMAIL
  ) {
    return res.status(403).json({
      success: false,
      message: "Admin access required.",
    });
  }
  return next();
};
