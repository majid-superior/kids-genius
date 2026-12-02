import prisma from "../lib/prisma.js";
import { buildLeaderboard } from "../lib/leaderboard.js";
import { verifyToken } from "../lib/auth.js";

export const getPublicLeaderboard = async (req, res, next) => {
  try {
    // Optional auth — if a valid token is provided, mark the current user's entry as "You"
    let currentUserEmail = null;
    const authHeader = req.headers.authorization || "";
    if (authHeader.startsWith("Bearer ")) {
      try {
        const token = authHeader.slice(7).trim();
        const decoded = verifyToken(token);
        if (decoded?.sub) currentUserEmail = decoded.sub;
      } catch (_err) {
        // Ignore invalid/expired tokens on the public endpoint
      }
    }

    const { entries } = await buildLeaderboard();

    const publicLeaderboard = entries.slice(0, 50).map((item) => ({
      rank: item.rank,
      name: item.name,
      isCurrentUser: item.email === currentUserEmail,
      quizzesPlayed: item.quizzesPlayed,
      totalScore: item.totalScore,
      totalQuestions: item.totalQuestions,
      avgPercentage: item.avgPercentage,
      bestScore: item.bestScore,
    }));

    return res.status(200).json({
      success: true,
      data: {
        leaderboard: publicLeaderboard,
        totalPlayers: entries.length,
      },
    });
  } catch (error) {
    return next(error);
  }
};
