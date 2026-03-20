import { Router, type IRouter, type Request } from "express";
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
import { buildAmazonSearchUrl } from "../lib/affiliateLinks";
import crypto from "crypto";
import { sendQuestionnaireEmail } from "../lib/email";

const router: IRouter = Router();

const PREFERENCE_QUESTIONS = [
  "What are some of your hobbies or interests?",
  "Do you prefer experiences (spa days, classes) or physical gifts?",
  "What's a gift you've always wanted but never bought yourself?",
  "What's your preferred style: practical, sentimental, luxurious, or quirky?",
  "Is there anything you definitely don't want or need?",
];

function buildPriceRange(budget: string): string {
  switch (budget) {
    case "under-25":
      return "Under $25";
    case "25-50":
      return "$25 - $50";
    case "50-100":
      return "$50 - $100";
    case "100-plus":
      return "$100+";
    default:
      return "Flexible budget";
  }
}

function inferPersonaFromAnswers(answers: Record<string, string>): string {
  const combined = Object.values(answers).join(" ").toLowerCase();
  if (/garden|plant|outdoor|nature/.test(combined)) return "nature-loving recipient";
  if (/book|read|journal|write/.test(combined)) return "curious creative";
  if (/coffee|tea|cozy|home/.test(combined)) return "cozy homebody";
  if (/travel|trip|adventure|camp|hike/.test(combined)) return "adventurous explorer";
  if (/tech|gadget|gaming|computer/.test(combined)) return "tech enthusiast";
  if (/art|craft|paint|design/.test(combined)) return "artful maker";
  return "thoughtful recipient";
}

function buildQuestionnaireRecommendations(
  recipientName: string,
  budget: string,
  answers: Record<string, string>,
) {
  const combined = Object.values(answers).join(" ").toLowerCase();
  const priceRange = buildPriceRange(budget);

  const suggestions = [
    {
      id: "brief-1",
      title: /garden|plant|outdoor|nature/.test(combined)
        ? "Personalized Garden Tool Set"
        : /book|read|journal|write/.test(combined)
          ? "Leather Reading Journal"
          : /tech|gadget|gaming|computer/.test(combined)
            ? "Desk Tech Organizer"
            : "Personalized Everyday Keepsake",
      description:
        "A practical but thoughtful gift shaped around the interests shared in the questionnaire.",
      priceRange,
      category: "Personalized",
      amazonSearchUrl: buildAmazonSearchUrl(
        /garden|plant|outdoor|nature/.test(combined)
          ? "personalized garden tool set"
          : /book|read|journal|write/.test(combined)
            ? "leather reading journal gift"
            : /tech|gadget|gaming|computer/.test(combined)
              ? "desk tech organizer gift"
              : `personalized gift for ${recipientName}`,
      ),
      etsySearchUrl: "",
      emoji: "🎁",
      whyItFits:
        "It reflects the strongest preference themes they shared and still feels personal.",
    },
    {
      id: "brief-2",
      title: /coffee|tea|cozy|home/.test(combined)
        ? "Artisan Mug and Comfort Set"
        : /travel|trip|adventure|camp|hike/.test(combined)
          ? "Adventure Journal Kit"
          : /art|craft|paint|design/.test(combined)
            ? "Creative Workshop Kit"
            : "Curated Hobby Gift Box",
      description:
        "A bundled idea that turns their daily habits or favorite downtime into something special.",
      priceRange,
      category: "Lifestyle",
      amazonSearchUrl: buildAmazonSearchUrl(
        /coffee|tea|cozy|home/.test(combined)
          ? "artisan mug comfort gift set"
          : /travel|trip|adventure|camp|hike/.test(combined)
            ? "adventure journal travel gift"
            : /art|craft|paint|design/.test(combined)
              ? "creative diy workshop kit gift"
              : `hobby gift box for ${recipientName}`,
      ),
      etsySearchUrl: "",
      emoji: "✨",
      whyItFits:
        "It turns the lifestyle details from their answers into something they can use right away.",
    },
    {
      id: "brief-3",
      title: /minimal|simple|practical/.test(combined)
        ? "Minimalist Catchall Tray"
        : /luxury|premium|nice/.test(combined)
          ? "Premium Self-Care Set"
          : "Thoughtful Upgrade Pick",
      description:
        "A polished option that feels elevated without drifting too far from their stated preferences.",
      priceRange,
      category: "Upgrade",
      amazonSearchUrl: buildAmazonSearchUrl(
        /minimal|simple|practical/.test(combined)
          ? "minimalist catchall tray gift"
          : /luxury|premium|nice/.test(combined)
            ? "premium self care gift set"
            : `thoughtful gift upgrade for ${recipientName}`,
      ),
      etsySearchUrl: "",
      emoji: "💫",
      whyItFits:
        "It balances usefulness with a little bit of delight, which works well for questionnaire-based gifting.",
    },
    {
      id: "brief-4",
      title: "Experience-Inspired Gift Pick",
      description:
        "A search-friendly option built from the interests and style notes they shared in their responses.",
      priceRange,
      category: "Flexible",
      amazonSearchUrl: buildAmazonSearchUrl(
        `${Object.values(answers).join(" ").slice(0, 60)} gift idea`,
      ),
      etsySearchUrl: "",
      emoji: "🛍️",
      whyItFits:
        "It gives you a broader shopping direction while still staying anchored to their answers.",
    },
  ];

  return {
    persona: inferPersonaFromAnswers(answers),
    suggestions,
  };
}

function getPublicAppUrl(req: Request): string {
  const configured = process.env["APP_URL"]?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  const forwardedProto = req.headers["x-forwarded-proto"];
  const proto =
    typeof forwardedProto === "string" ? forwardedProto : req.protocol;
  const forwardedHost = req.headers["x-forwarded-host"];
  const host =
    typeof forwardedHost === "string" ? forwardedHost : req.get("host");

  return `${proto}://${host ?? "localhost"}`;
}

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

    const baseUrl = getPublicAppUrl(req);

    res.json({
      links: links.map((l) => ({
        token: l.token,
        recipientName: l.recipientName,
        recipientEmail: l.recipientEmail ?? undefined,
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
    const { creatorName, recipientName, recipientEmail, sessionId } = parsed.data;
    const token = crypto.randomBytes(16).toString("hex");

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await db.insert(surpriseLinksTable).values({
      token,
      creatorName,
      recipientName,
      recipientEmail,
      sessionId,
      isCompleted: false,
      expiresAt,
    });

    const baseUrl = getPublicAppUrl(req);
    const questionnaireUrl = `${baseUrl}/surprise/${token}`;

    await sendQuestionnaireEmail({
      creatorName: creatorName ?? null,
      recipientName,
      recipientEmail,
      questionnaireUrl,
    });

    res.status(201).json({
      token,
      url: questionnaireUrl,
      expiresAt: expiresAt.toISOString(),
    });
  } catch (err) {
    console.error("Questionnaire email create error:", err);
    res.status(500).json({ error: "Failed to send questionnaire email" });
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
    const recommendations = buildQuestionnaireRecommendations(
      link.recipientName,
      bodyParsed.data.budget,
      answers,
    );

    res.json(recommendations);
  } catch (err) {
    console.error("Recommend from surprise link error:", err);
    res.status(500).json({ error: "Failed to generate recommendations" });
  }
});

export default router;
