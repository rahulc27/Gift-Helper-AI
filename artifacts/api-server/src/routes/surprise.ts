import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { surpriseLinksTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import {
  CreateSurpriseLinkBody,
  GetSurpriseLinkParams,
  SubmitSurprisePreferencesParams,
  SubmitSurprisePreferencesBody,
} from "@workspace/api-zod";
import crypto from "crypto";

const router: IRouter = Router();

const PREFERENCE_QUESTIONS = [
  "What are some of your hobbies or interests?",
  "Do you prefer experiences (spa days, classes) or physical gifts?",
  "What's a gift you've always wanted but never bought yourself?",
  "What's your preferred style: practical, sentimental, luxurious, or quirky?",
  "Is there anything you definitely don't want or need?",
];

router.post("/surprise/links", async (req, res) => {
  try {
    const parsed = CreateSurpriseLinkBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }
    const { creatorName, recipientName, sessionId } = parsed.data;
    const token = crypto.randomBytes(16).toString("hex");

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await db.insert(surpriseLinksTable).values({
      token,
      creatorName,
      recipientName,
      sessionId,
      isCompleted: false,
      expiresAt,
    });

    const baseUrl = process.env.REPLIT_DOMAINS
      ? `https://${process.env.REPLIT_DOMAINS.split(",")[0]}`
      : "http://localhost";

    res.status(201).json({
      token,
      url: `${baseUrl}/surprise/${token}`,
      expiresAt: expiresAt.toISOString(),
    });

  } catch (err) {
    console.error("Surprise link create error:", err);
    res.status(500).json({ error: "Failed to create surprise link" });
  }
});

router.get("/surprise/links/:token", async (req, res) => {
  try {
    const parsed = GetSurpriseLinkParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid token" });
      return;
    }
    const [link] = await db
      .select()
      .from(surpriseLinksTable)
      .where(eq(surpriseLinksTable.token, parsed.data.token))
      .limit(1);

    if (!link) {
      res.status(404).json({ error: "Link not found" });
      return;
    }

    res.json({
      token: link.token,
      creatorName: link.creatorName,
      recipientName: link.recipientName,
      isCompleted: link.isCompleted,
      questions: PREFERENCE_QUESTIONS,
    });
  } catch (err) {
    console.error("Surprise link get error:", err);
    res.status(500).json({ error: "Failed to get surprise link" });
  }
});

router.post("/surprise/links/:token", async (req, res) => {
  try {
    const paramsParsed = SubmitSurprisePreferencesParams.safeParse(req.params);
    const bodyParsed = SubmitSurprisePreferencesBody.safeParse(req.body);

    if (!paramsParsed.success || !bodyParsed.success) {
      res.status(400).json({ error: "Invalid request" });
      return;
    }

    await db
      .update(surpriseLinksTable)
      .set({ isCompleted: true, answers: bodyParsed.data.answers })
      .where(eq(surpriseLinksTable.token, paramsParsed.data.token));

    res.json({ success: true, message: "Thank you for sharing your preferences!" });
  } catch (err) {
    console.error("Surprise submit error:", err);
    res.status(500).json({ error: "Failed to submit preferences" });
  }
});

export default router;
