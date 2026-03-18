import { Router, type IRouter } from "express";
import { GenerateCardBody } from "@workspace/api-zod";
import { generateImageBuffer } from "@workspace/integrations-openai-ai-server/image";

const router: IRouter = Router();

router.post("/cards/generate", async (req, res) => {
  try {
    const parsed = GenerateCardBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }
    const { occasion, recipientName, message, style } = parsed.data;

    const styleHint = style || "soft watercolor illustration";
    const prompt = `Create a beautiful, warm, heartfelt digital greeting card for ${recipientName} for their ${occasion}. 
Style: ${styleHint}, elegant, pastel colors (pinks, beiges, soft whites), floral accents, hand-drawn feel.
The card should feel personal and celebratory. Include decorative elements like flowers, ribbons, or nature motifs appropriate for the occasion.
Do NOT include any text in the image. The card should be portrait orientation, warm and inviting.
Message inspiration: ${message}`;

    const buffer = await generateImageBuffer(prompt, "1024x1024");
    const b64 = buffer.toString("base64");

    res.json({
      imageUrl: `data:image/png;base64,${b64}`,
      message: message,
    });
  } catch (err) {
    console.error("Card generation error:", err);
    res.status(500).json({ error: "Failed to generate card" });
  }
});

export default router;
