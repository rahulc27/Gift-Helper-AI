import { Router, type IRouter } from "express";
import { GetGiftRecommendationsBody } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

const SURPRISE_PREFERENCES_QUESTIONS = [
  "What are some of your hobbies or interests?",
  "Do you prefer experiences (like spa days, cooking classes) or physical gifts?",
  "What's a gift you've always wanted but never bought for yourself?",
  "What's your preferred style: practical, sentimental, luxurious, or quirky?",
  "Are there any things you definitely don't want or need?",
];

router.post("/gifts/recommend", async (req, res) => {
  try {
    const parsed = GetGiftRecommendationsBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }
    const { recipient, vibe, budget } = parsed.data;

    const prompt = `You are a gifting expert. Based on the following:
- Recipient: ${recipient}
- Vibe/Occasion: ${vibe}
- Budget: ${budget}

Generate exactly 4 unique, creative, and thoughtful gift recommendations. Focus on niche, independent, handcrafted, or artisan gifts that would be found on Etsy.

Return ONLY valid JSON with this exact structure:
{
  "persona": "a short 2-3 word description of the recipient persona",
  "suggestions": [
    {
      "id": "unique-id-1",
      "title": "Gift Name",
      "description": "2-3 sentence description of the gift",
      "priceRange": "price range matching budget",
      "category": "category name",
      "etsySearchQuery": "specific etsy search query for this gift",
      "emoji": "single relevant emoji",
      "whyItFits": "1-2 sentence explanation of why this is perfect for them"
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
      persona: parsed2.persona || "thoughtful recipient",
      suggestions,
    });
  } catch (err) {
    console.error("Gift recommendation error:", err);
    res.status(500).json({ error: "Failed to generate recommendations" });
  }
});

export { SURPRISE_PREFERENCES_QUESTIONS };
export default router;
