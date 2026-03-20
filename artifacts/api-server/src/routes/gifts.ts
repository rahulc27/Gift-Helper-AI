import { Router, type IRouter } from "express";
import {
  GetGiftRecommendationsBody,
  GetGiftRecommendationsResponse,
} from "@workspace/api-zod";
import { buildAmazonSearchUrl } from "../lib/affiliateLinks";

const router: IRouter = Router();

const SURPRISE_PREFERENCES_QUESTIONS = [
  "What are some of your hobbies or interests?",
  "Do you prefer experiences (like spa days, cooking classes) or physical gifts?",
  "What's a gift you've always wanted but never bought for yourself?",
  "What's your preferred style: practical, sentimental, luxurious, or quirky?",
  "Are there any things you definitely don't want or need?",
];

type GiftSuggestion = {
  id: string;
  title: string;
  description: string;
  priceRange: string;
  category: string;
  amazonSearchUrl: string;
  etsySearchUrl: string;
  emoji: string;
  whyItFits: string;
};

function toTitleCase(value: string): string {
  return value
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase() + part.slice(1))
    .join(" ");
}

function buildPersona(recipient: string, vibe: string): string {
  const compactRecipient = recipient.trim().toLowerCase();

  if (compactRecipient.includes("mom")) return "nurturing homebody";
  if (compactRecipient.includes("dad")) return "hands-on favorite";
  if (compactRecipient.includes("friend")) return "thoughtful bestie";
  if (compactRecipient.includes("brother")) return "fun-loving sibling";
  if (compactRecipient.includes("sister")) return "stylish sibling";
  if (compactRecipient.includes("teacher")) return "appreciated mentor";
  if (compactRecipient.includes("coworker")) return "office all-star";

  return `${toTitleCase(vibe)} Gift Lover`;
}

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

function buildFallbackSuggestions(
  recipient: string,
  vibe: string,
  budget: string,
): GiftSuggestion[] {
  const priceRange = buildPriceRange(budget);
  const recipientLabel = recipient.trim() || "your recipient";

  const vibeTemplates: Record<
    string,
    Array<
      Omit<
        GiftSuggestion,
        "id" | "priceRange" | "etsySearchUrl" | "amazonSearchUrl"
      > & { search: string }
    >
  > = {
    cozy: [
      {
        title: "Personalized Knit Throw",
        description:
          "A soft custom blanket that makes movie nights and slow mornings feel extra special.",
        category: "Home Comfort",
        emoji: "🧶",
        whyItFits:
          `It gives ${recipientLabel} something warm, useful, and personal they will keep reaching for.`,
        search: "personalized knit throw blanket gift",
      },
      {
        title: "Hand-poured Candle Set",
        description:
          "An artisan candle bundle with relaxing scents that turns any room into a calming retreat.",
        category: "Self Care",
        emoji: "🕯️",
        whyItFits:
          `The cozy mood matches the vibe perfectly and feels easy to enjoy every day.`,
        search: "hand poured candle gift set cozy",
      },
      {
        title: "Ceramic Tea Mug",
        description:
          "A handmade mug with character, ideal for tea, coffee, or hot chocolate rituals.",
        category: "Kitchen",
        emoji: "🍵",
        whyItFits:
          `It is small enough to feel practical and special enough to still feel like a treat.`,
        search: "handmade ceramic tea mug artisan",
      },
      {
        title: "Relaxation Gift Box",
        description:
          "A curated box with bath salts, balm, and comfort-focused extras for an instant unwind session.",
        category: "Gift Box",
        emoji: "🛁",
        whyItFits:
          `It wraps the whole cozy experience into one easy, thoughtful present.`,
        search: "relaxation self care gift box handmade",
      },
    ],
    adventurous: [
      {
        title: "National Parks Journal",
        description:
          "A keepsake journal for planning trips, recording hikes, and tracking favorite outdoor memories.",
        category: "Travel",
        emoji: "🏔️",
        whyItFits:
          `It supports future adventures while still feeling personal and creative.`,
        search: "national parks adventure journal gift",
      },
      {
        title: "Custom Camp Mug",
        description:
          "A durable enamel mug personalized for road trips, campfires, and weekend escapes.",
        category: "Outdoor Gear",
        emoji: "🏕️",
        whyItFits:
          `It is useful on actual trips and also feels fun to display between adventures.`,
        search: "personalized camp mug adventure gift",
      },
      {
        title: "Scratch-off Travel Map",
        description:
          "A visual way to celebrate places visited and inspire the next destination.",
        category: "Decor",
        emoji: "🗺️",
        whyItFits:
          `It turns their travel stories into something interactive and motivating.`,
        search: "scratch off travel map gift",
      },
      {
        title: "Leather Field Notes Cover",
        description:
          "A rugged notebook cover for trip plans, trail notes, and on-the-go ideas.",
        category: "Accessories",
        emoji: "📓",
        whyItFits:
          `It feels tailored to someone who likes exploring and keeping track of experiences.`,
        search: "leather field notes cover travel gift",
      },
    ],
    romantic: [
      {
        title: 'Custom Star Map Print',
        description:
          "A personalized print capturing the night sky from a meaningful date and place.",
        category: "Wall Art",
        emoji: "🌌",
        whyItFits:
          `It feels intimate and sentimental without being generic.`,
        search: "custom star map personalized romantic gift",
      },
      {
        title: "Engraved Jewelry Dish",
        description:
          "A handmade catchall with a sweet message for everyday reminders of your relationship.",
        category: "Keepsakes",
        emoji: "💍",
        whyItFits:
          `It is practical for daily use while still carrying emotional value.`,
        search: "engraved jewelry dish romantic gift",
      },
      {
        title: "Love Letter Book",
        description:
          "A fill-in or custom booklet that turns memories, jokes, and appreciation into a keepsake.",
        category: "Stationery",
        emoji: "💌",
        whyItFits:
          `It makes the gift feel deeply personal and hard to replace.`,
        search: "custom love letter book gift",
      },
      {
        title: "Date Night Box",
        description:
          "A curated bundle with playful prompts or themed accessories for a cozy night together.",
        category: "Experience",
        emoji: "🥂",
        whyItFits:
          `It creates a shared moment instead of just another object.`,
        search: "date night box romantic gift handmade",
      },
    ],
    practical: [
      {
        title: "Personalized Catchall Tray",
        description:
          "A sleek tray for keys, wallet, jewelry, or desk essentials with a custom touch.",
        category: "Organization",
        emoji: "🧺",
        whyItFits:
          `It is genuinely useful and still feels elevated enough to be gift-worthy.`,
        search: "personalized catchall tray practical gift",
      },
      {
        title: "Monogram Tech Organizer",
        description:
          "A compact organizer for chargers, cables, and small gadgets for travel or work.",
        category: "Tech",
        emoji: "🔌",
        whyItFits:
          `It solves a real everyday problem for busy people.`,
        search: "monogram tech organizer pouch gift",
      },
      {
        title: "Recipe or Note Holder Stand",
        description:
          "A handmade stand that helps in the kitchen or on a desk without taking up much space.",
        category: "Home Utility",
        emoji: "📚",
        whyItFits:
          `It is simple, versatile, and easy to use right away.`,
        search: "wood recipe stand handmade gift",
      },
      {
        title: "Customized Planner Pad",
        description:
          "A personalized planning pad that helps keep schedules, goals, or errands under control.",
        category: "Stationery",
        emoji: "🗓️",
        whyItFits:
          `It supports their routines while still feeling thoughtful and tailored.`,
        search: "personalized planner pad gift",
      },
    ],
    luxury: [
      {
        title: "Silk Sleep Set",
        description:
          "A polished self-care gift with a premium feel and everyday comfort.",
        category: "Self Care",
        emoji: "🛌",
        whyItFits:
          `It feels indulgent in a way that many people would not buy for themselves.`,
        search: "silk sleep set luxury gift",
      },
      {
        title: "Handmade Leather Weekender Tag",
        description:
          "A refined travel accessory with custom detailing and a polished finish.",
        category: "Travel",
        emoji: "🧳",
        whyItFits:
          `It brings a boutique, high-end feel without being overdone.`,
        search: "personalized leather travel accessory luxury gift",
      },
      {
        title: "Artisan Perfume Sampler",
        description:
          "A niche fragrance collection that feels sophisticated and personal.",
        category: "Fragrance",
        emoji: "🌿",
        whyItFits:
          `It offers a special experience and a sense of discovery.`,
        search: "artisan perfume sampler luxury gift",
      },
      {
        title: "Marble Vanity Tray",
        description:
          "A chic display piece for perfumes, candles, or jewelry with a boutique look.",
        category: "Home Decor",
        emoji: "✨",
        whyItFits:
          `It instantly upgrades a space and feels elegant from the first glance.`,
        search: "marble vanity tray luxury gift handmade",
      },
    ],
    creative: [
      {
        title: "Illustrated Portrait Print",
        description:
          "A custom artwork piece that feels one-of-a-kind and display-ready.",
        category: "Art",
        emoji: "🎨",
        whyItFits:
          `It celebrates personality in a way that feels imaginative and memorable.`,
        search: "custom illustrated portrait gift",
      },
      {
        title: "Pottery Paint Kit",
        description:
          "A hands-on creative kit that turns an evening into a fun making session.",
        category: "DIY Kit",
        emoji: "🖌️",
        whyItFits:
          `It is perfect for someone who enjoys trying something expressive and tactile.`,
        search: "pottery paint kit creative gift",
      },
      {
        title: "Handbound Sketchbook",
        description:
          "A beautiful sketchbook with artisanal details that makes creating feel extra inspiring.",
        category: "Stationery",
        emoji: "📒",
        whyItFits:
          `It encourages their creative habits while still being practical.`,
        search: "handbound sketchbook artist gift",
      },
      {
        title: "Block Print Tote Bag",
        description:
          "A functional everyday tote with bold handmade artwork and personality.",
        category: "Accessories",
        emoji: "👜",
        whyItFits:
          `It blends usefulness with an artistic point of view.`,
        search: "block print tote bag handmade gift",
      },
    ],
  };

  const templates = vibeTemplates[vibe] ?? vibeTemplates.practical;

  return templates.slice(0, 4).map((template, index) => ({
    id: `${vibe || "gift"}-${index + 1}`,
    title: template.title,
    description: template.description,
    priceRange,
    category: template.category,
    emoji: template.emoji,
    whyItFits: template.whyItFits,
    amazonSearchUrl: buildAmazonSearchUrl(template.search),
    etsySearchUrl: "",
  }));
}

async function getAiGiftRecommendations(
  recipient: string,
  vibe: string,
  budget: string,
) {
  throw new Error(
    `AI gift suggestions are disabled. Using free curated suggestions for ${recipient} (${vibe}, ${budget}).`,
  );
}

router.post("/gifts/recommend", async (req, res) => {
  const parsed = GetGiftRecommendationsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { recipient, vibe, budget } = parsed.data;

  try {
    const aiResponse = await getAiGiftRecommendations(recipient, vibe, budget);
    const response = GetGiftRecommendationsResponse.parse({
      ...aiResponse,
      isAiGenerated: true,
    });
    res.json(response);
    return;
  } catch (err) {
    console.error("Gift recommendation AI fallback triggered:", err);
  }

  const fallbackResponse = GetGiftRecommendationsResponse.parse({
    persona: buildPersona(recipient, vibe),
    suggestions: buildFallbackSuggestions(recipient, vibe, budget),
    isAiGenerated: false,
  });

  res.json(fallbackResponse);
});

export { SURPRISE_PREFERENCES_QUESTIONS };
export default router;
