import { Router, type IRouter } from "express";
import { GenerateImageBody } from "@workspace/api-zod";
import { generateImageBuffer } from "@workspace/integrations-openai-ai-server/image";

const router: IRouter = Router();

router.post("/openai/generate-image", async (req, res) => {
  try {
    const parsed = GenerateImageBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }
    const { prompt, size } = parsed.data;
    const validSize = (size as "1024x1024" | "512x512" | "256x256") || "1024x1024";
    const buffer = await generateImageBuffer(prompt, validSize);
    res.json({ b64_json: buffer.toString("base64") });
  } catch (err) {
    console.error("Image generation error:", err);
    res.status(500).json({ error: "Failed to generate image" });
  }
});

export default router;
