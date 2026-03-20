import { Router, type IRouter } from "express";
import { GenerateCardBody, GenerateCardResponse } from "@workspace/api-zod";

const router: IRouter = Router();
const CARD_GENERATION_ENABLED = false;

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function wrapLines(text: string, lineLength = 24): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= lineLength) {
      current = next;
      continue;
    }

    if (current) lines.push(current);
    current = word;
  }

  if (current) lines.push(current);

  return lines.slice(0, 4);
}

function buildFallbackCardDataUrl(
  occasion: string,
  recipientName: string,
  message: string,
) {
  const lines = wrapLines(message, 26);
  const tspans = lines
    .map(
      (line, index) =>
        `<tspan x="512" dy="${index === 0 ? 0 : 42}">${escapeXml(line)}</tspan>`,
    )
    .join("");

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fff6f4" />
          <stop offset="50%" stop-color="#f7d6da" />
          <stop offset="100%" stop-color="#f1e3d3" />
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="35%" r="55%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="1024" height="1024" fill="url(#bg)" />
      <circle cx="200" cy="180" r="170" fill="#ffffff" opacity="0.35" />
      <circle cx="854" cy="210" r="200" fill="#ffffff" opacity="0.28" />
      <circle cx="520" cy="760" r="320" fill="url(#glow)" />
      <rect x="98" y="98" width="828" height="828" rx="40" fill="#ffffff" fill-opacity="0.68" stroke="#f0c7c9" stroke-width="4" />
      <g opacity="0.9">
        <circle cx="172" cy="872" r="18" fill="#e8a4a8" />
        <circle cx="198" cy="836" r="14" fill="#f4c7a1" />
        <circle cx="852" cy="180" r="18" fill="#e8a4a8" />
        <circle cx="824" cy="212" r="13" fill="#f4c7a1" />
      </g>
      <text x="512" y="228" text-anchor="middle" font-family="Georgia, serif" font-size="40" fill="#b46a72" letter-spacing="4">WITH LOVE</text>
      <text x="512" y="330" text-anchor="middle" font-family="Georgia, serif" font-size="74" font-weight="700" fill="#60363c">${escapeXml(occasion)}</text>
      <text x="512" y="420" text-anchor="middle" font-family="Georgia, serif" font-size="42" fill="#7d4e55">for ${escapeXml(recipientName)}</text>
      <text x="512" y="560" text-anchor="middle" font-family="Georgia, serif" font-size="32" fill="#6b4b4f">${tspans}</text>
      <text x="512" y="820" text-anchor="middle" font-family="Georgia, serif" font-size="28" fill="#9c6a70">A little handmade note, just for you.</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

router.post("/cards/generate", async (req, res) => {
  if (!CARD_GENERATION_ENABLED) {
    res.status(503).json({
      error: "Card generation is temporarily disabled",
    });
    return;
  }

  const parsed = GenerateCardBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { occasion, recipientName, message, style } = parsed.data;

  try {
    const { generateImageBuffer } = await import(
      "@workspace/integrations-openai-ai-server/image"
    );

    const styleHint = style || "soft watercolor illustration";
    const prompt = `Create a beautiful, warm, heartfelt digital greeting card for ${recipientName} for their ${occasion}. 
Style: ${styleHint}, elegant, pastel colors (pinks, beiges, soft whites), floral accents, hand-drawn feel.
The card should feel personal and celebratory. Include decorative elements like flowers, ribbons, or nature motifs appropriate for the occasion.
Do NOT include any text in the image. The card should be portrait orientation, warm and inviting.
Message inspiration: ${message}`;

    const buffer = await generateImageBuffer(prompt, "1024x1024");
    const b64 = buffer.toString("base64");

    const response = GenerateCardResponse.parse({
      imageUrl: `data:image/png;base64,${b64}`,
      message,
    });

    res.json(response);
    return;
  } catch (err) {
    console.error("Card generation fallback triggered:", err);
  }

  const fallbackResponse = GenerateCardResponse.parse({
    imageUrl: buildFallbackCardDataUrl(occasion, recipientName, message),
    message,
  });

  res.json(fallbackResponse);
});

export default router;
