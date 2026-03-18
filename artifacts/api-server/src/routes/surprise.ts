import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { surpriseLinksTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import {
  CreateSurpriseLinkBody,
  GetSurpriseLinkParams,
  SubmitSurprisePreferencesParams,
  SubmitSurprisePreferencesBody,
  RecommendFromSurpriseLinkBody,
  RecommendFromSurpriseLinkParams,
  GetMySurpriseLinksQueryParams,
} from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import crypto from "crypto";

const router: IRouter = Router();

const PREFERENCE_QUESTIONS = [
  "What are some of your hobbies or interests?",
  "Do you prefer experiences (spa days, classes) or physical gifts?",
  "What's a gift you've always wanted but never bought yourself?",
  "What's your preferred style: practical, sentimental, luxurious, or quirky?",
  "Is there anything you definitely don't want or need?",
];

router.get("/surprise/links", async (req, res) => {
  try {
    const parsed = GetMySurpriseLinksQueryParams.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: "sessionId is required" });
      return;
    }
    const { sessionId } = parsed.data;
    const links = await db
      .select()
      .from(surpriseLinksTable)
      .where(eq(surpriseLinksTable.sessionId, sessionId))
      .orderBy(surpriseLinksTable.createdAt);

    const baseUrl = process.env.REPLIT_DOMAINS
      ? `https://${process.env.REPLIT_DOMAINS.split(",")[0]}`
      : "http://localhost";

    res.json({
      links: links.map((l) => ({
        token: l.token,
        recipientName: l.recipientName,
        isCompleted: l.isCompleted,
        createdAt: l.createdAt.toISOString(),
        url: `${baseUrl}/surprise/${l.token}`,
        answers: l.answers as Record<string, string> | null,
      })),
    });
  } catch (err) {
    console.error("Get surprise links error:", err);
    res.status(500).json({ error: "Failed to get surprise links" });
  }
});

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

router.post("/surprise/links/:token/recommend", async (req, res) => {
  try {
    const paramsParsed = RecommendFromSurpriseLinkParams.safeParse(req.params);
    const bodyParsed = RecommendFromSurpriseLinkBody.safeParse(req.body);

    if (!paramsParsed.success || !bodyParsed.success) {
      res.status(400).json({ error: "Invalid request" });
      return;
    }

    const [link] = await db
      .select()
      .from(surpriseLinksTable)
      .where(eq(surpriseLinksTable.token, paramsParsed.data.token))
      .limit(1);

    if (!link || !link.isCompleted || !link.answers) {
      res.status(400).json({ error: "Surprise link has no completed answers yet" });
      return;
    }

    const answers = link.answers as Record<string, string>;
    const answerSummary = PREFERENCE_QUESTIONS.map((q, i) => {
      const key = Object.keys(answers)[i] || q;
      const ans = answers[key] || answers[Object.keys(answers)[i]] || "Not answered";
      return `Q: ${q}\nA: ${ans}`;
    }).join("\n\n");

    const prompt = `You are a gifting expert. Based on preferences shared by ${link.recipientName}, generate personalized gift recommendations.

Recipient: ${link.recipientName}
Budget: ${bodyParsed.data.budget}

Their preferences:
${answerSummary}

Generate exactly 4 unique, thoughtful gift suggestions perfect for this person. Focus on niche, handcrafted, artisan gifts found on Etsy.

Return ONLY valid JSON:
{
  "persona": "short 2-3 word persona",
  "suggestions": [
    {
      "id": "unique-id",
      "title": "Gift Name",
      "description": "2-3 sentence description",
      "priceRange": "price range",
      "category": "category",
      "etsySearchQuery": "specific etsy search query",
      "emoji": "single emoji",
      "whyItFits": "1-2 sentences why this is perfect for them based on their answers"
    }
  ]
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 2000,
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content ?? "{}";
    let parsed2: any;
    try {
      parsed2 = JSON.parse(content);
    } catch {
      res.status(500).json({ error: "Failed to parse AI response" });
      return;
    }

    const suggestions = (parsed2.suggestions || []).map((s: any) => ({
      ...s,
      etsySearchUrl: `https://www.etsy.com/search?q=${encodeURIComponent(s.etsySearchQuery || s.title)}`,
    }));

    res.json({
      persona: parsed2.persona || "thoughtful individual",
      suggestions,
    });
  } catch (err) {
    console.error("Recommend from surprise link error:", err);
    res.status(500).json({ error: "Failed to generate recommendations" });
  }
});

export default router;
