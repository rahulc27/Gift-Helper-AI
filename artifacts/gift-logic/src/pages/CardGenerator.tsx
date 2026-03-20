import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ImageIcon, Wand2, Download, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGenerateCard } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

const CARD_GENERATION_ENABLED = false;

function sanitizeFilenamePart(value: string) {
  return value.trim().replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "");
}

function getDownloadExtension(imageUrl: string, contentType: string | null) {
  if (contentType?.includes("svg")) return "svg";
  if (contentType?.includes("png")) return "png";
  if (contentType?.includes("jpeg")) return "jpg";
  if (imageUrl.startsWith("data:image/svg+xml")) return "svg";
  if (imageUrl.startsWith("data:image/png")) return "png";
  if (imageUrl.startsWith("data:image/jpeg")) return "jpg";
  return "png";
}

export default function CardGenerator() {
  const [occasion, setOccasion] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [message, setMessage] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);

  const { toast } = useToast();
  const generateMutation = useGenerateCard();

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();

    if (!CARD_GENERATION_ENABLED) {
      toast({
        title: "Card generation is paused",
        description: "This feature is temporarily disabled while we simplify the launch.",
      });
      return;
    }

    generateMutation.mutate(
      {
        data: {
          occasion,
          recipientName,
          message,
          style: "soft watercolor illustration, floral accents, pastel",
        },
      },
      {
        onSuccess: () => {
          toast({ title: "Card generated beautifully! ✨" });
        },
        onError: () => {
          toast({
            title: "Generation failed",
            description: "Our artists are taking a break. Try again in a moment.",
            variant: "destructive",
          });
        },
      }
    );
  };

  const imageUrl = generateMutation.data?.imageUrl;

  const handleDownload = async () => {
    if (!imageUrl) return;

    setIsDownloading(true);

    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const extension = getDownloadExtension(imageUrl, blob.type);
      const safeRecipient = sanitizeFilenamePart(recipientName) || "generated";
      const link = document.createElement("a");

      link.href = objectUrl;
      link.download = `${safeRecipient}-card.${extension}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      toast({
        title: "Download failed",
        description: "We couldn't save the card just yet. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-6xl mx-auto space-y-8"
    >
      <div className="text-center space-y-4 mb-12">
        <div className="inline-flex items-center justify-center p-3 bg-accent/10 rounded-full mb-2">
          <ImageIcon className="w-8 h-8 text-accent" />
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold">AI Card Generator</h1>
        <p className="text-muted-foreground text-lg">
          Create a custom, beautiful digital card to send with your gift.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 lg:gap-12 items-start">
        {/* Generator Form */}
        <div className="glass-card p-6 sm:p-8 rounded-3xl bg-white/60 border border-border/40 shadow-sm">
          <h3 className="text-2xl font-bold mb-6 flex items-center">
            <Wand2 className="w-5 h-5 mr-2 text-primary" /> Card Details
          </h3>

          <form onSubmit={handleGenerate} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-sm font-medium ml-1">Occasion</label>
              <input
                required
                type="text"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                placeholder="e.g. 1st Anniversary, Birthday, Graduation"
                className="w-full px-4 py-3 rounded-xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium ml-1">Recipient's Name</label>
              <input
                required
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g. Sarah"
                className="w-full px-4 py-3 rounded-xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium ml-1">Personal Message</label>
              <textarea
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write something sweet..."
                className="w-full px-4 py-3 rounded-xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none transition-all resize-none h-32"
              />
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full mt-4 group"
              disabled={generateMutation.isPending || !CARD_GENERATION_ENABLED}
            >
              {generateMutation.isPending ? (
                <>
                  Painting your card <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                </>
              ) : (
                <>
                  {CARD_GENERATION_ENABLED ? "Generate Card" : "Coming Soon"}{" "}
                  <Sparkles className="w-4 h-4 ml-2 group-hover:scale-110 transition-transform" />
                </>
              )}
            </Button>
            {!CARD_GENERATION_ENABLED && (
              <p className="text-sm text-muted-foreground text-center">
                Card generation is temporarily disabled.
              </p>
            )}
          </form>
        </div>

        {/* Preview Area */}
        <div className="h-full min-h-[400px] rounded-3xl border-2 border-dashed border-border/60 bg-white/50 relative overflow-hidden flex items-center justify-center">
          <AnimatePresence mode="wait">
            {generateMutation.isPending && (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm z-10"
              >
                <div className="relative w-20 h-20 mb-4">
                  <div className="absolute inset-0 bg-primary/20 rounded-full animate-ping"></div>
                  <Wand2 className="absolute inset-0 m-auto w-8 h-8 text-primary animate-pulse" />
                </div>
                <p className="font-bold text-xl animate-pulse">Crafting your masterpiece...</p>
                <p className="text-sm text-muted-foreground mt-2">This takes about 15-20 seconds</p>
              </motion.div>
            )}

            {imageUrl ? (
              <motion.div
                key="result"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative w-full h-full p-4 flex flex-col"
              >
                <div className="relative w-full aspect-square rounded-2xl overflow-hidden shadow-2xl group">
                  <img
                    src={imageUrl}
                    alt="Generated Card"
                    className="w-full h-full object-cover"
                  />
                  {/* Text overlay */}
                  <div
                    className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center"
                    style={{ textShadow: "0 2px 10px rgba(0,0,0,0.4)" }}
                  >
                    <h2 className="text-white font-bold text-2xl mb-3 leading-tight drop-shadow-lg">
                      To {recipientName}, ✨
                    </h2>
                    <p className="text-white/95 italic text-base max-w-[80%] drop-shadow-md">
                      "{message}"
                    </p>
                  </div>

                  {/* Download overlay */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                    <button
                      type="button"
                      onClick={handleDownload}
                      disabled={isDownloading}
                      className="bg-white text-black px-6 py-3 rounded-full font-bold flex items-center hover:scale-105 transition-transform shadow-lg"
                    >
                      <Download className="w-5 h-5 mr-2" />
                      {isDownloading ? "Preparing Download..." : "Download Card"}
                    </button>
                  </div>
                </div>
                <p className="text-center text-sm text-muted-foreground mt-3">
                  Hover the card to download it 💌
                </p>
              </motion.div>
            ) : (
              !generateMutation.isPending && (
                <motion.div key="empty" className="text-center p-8">
                  <div className="w-24 h-24 bg-secondary/50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <ImageIcon className="w-10 h-10 text-muted-foreground/50" />
                  </div>
                  <p className="text-muted-foreground">
                    {CARD_GENERATION_ENABLED
                      ? "Your beautiful card will appear here"
                      : "Card generation is paused for now"}
                  </p>
                  <p className="text-sm text-muted-foreground/60 mt-1">
                    {CARD_GENERATION_ENABLED
                      ? "Fill in the details and click Generate"
                      : "We will bring this feature back after the initial launch."}
                  </p>
                </motion.div>
              )
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
