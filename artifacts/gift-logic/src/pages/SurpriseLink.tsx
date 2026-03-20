import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ChevronDown, ChevronUp, Gift, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useCreateSurpriseLink,
  useGetMySurpriseLinks,
  useRecommendFromSurpriseLink,
} from "@workspace/api-client-react";
import { getSessionId } from "@/lib/session";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { AuthGate } from "@/components/AuthGate";

const BUDGETS = [
  { id: "under-25", label: "Under $25" },
  { id: "25-50", label: "$25 – $50" },
  { id: "50-100", label: "$50 – $100" },
  { id: "100-plus", label: "$100+" },
];

function SurpriseLinkContent() {
  const [creatorName, setCreatorName] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [showForm, setShowForm] = useState(false);

  // Per-link state for gift recommendation
  const [activeLinkToken, setActiveLinkToken] = useState<string | null>(null);
  const [selectedBudget, setSelectedBudget] = useState("25-50");
  const [recommendations, setRecommendations] = useState<Record<string, any>>({});

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const sessionId = getSessionId();

  const createLinkMutation = useCreateSurpriseLink();
  const recommendMutation = useRecommendFromSurpriseLink();

  const { data: linksData, isLoading: linksLoading } = useGetMySurpriseLinks({ sessionId });
  const links = linksData?.links || [];

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    createLinkMutation.mutate(
      { data: { creatorName, recipientName, recipientEmail, sessionId } },
      {
        onSuccess: () => {
          toast({ title: "Questionnaire email sent! 🎉" });
          queryClient.invalidateQueries({ queryKey: ["/api/surprise/links"] });
          setCreatorName("");
          setRecipientName("");
          setRecipientEmail("");
          setShowForm(false);
        },
        onError: () => {
          toast({
            title: "Couldn't send questionnaire",
            description: "Check your email settings and try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  const handleFindGifts = (token: string) => {
    setActiveLinkToken(activeLinkToken === token ? null : token);
  };

  const handleRecommend = (token: string) => {
    recommendMutation.mutate(
      { token, data: { budget: selectedBudget } },
      {
        onSuccess: (data) => {
          setRecommendations((prev) => ({ ...prev, [token]: data }));
        },
        onError: () => {
          toast({
            title: "Couldn't generate recommendations",
            description: "Try again in a moment.",
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-2xl mx-auto space-y-8"
    >
      <div className="text-center space-y-4 mb-8">
        <div className="relative inline-block">
          <div className="absolute -inset-4 bg-primary/20 blur-xl rounded-full" />
          <div className="relative inline-flex items-center justify-center p-4 bg-white shadow-xl shadow-primary/10 rounded-full">
            <Sparkles className="w-10 h-10 text-primary" />
          </div>
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold">Gift Brief</h1>
        <p className="text-muted-foreground text-lg max-w-lg mx-auto">
          Email a short questionnaire to your recipient and use their answers to choose a better gift.
        </p>
      </div>

      {/* Create new link button */}
      <div className="flex justify-center">
        <Button
          size="lg"
          onClick={() => setShowForm(!showForm)}
          className="rounded-full px-8 gap-2"
        >
          <Sparkles className="w-4 h-4" />
          {showForm ? "Cancel" : "Send New Gift Brief"}
        </Button>
      </div>

      {/* Create form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-white/60 border border-border/40 shadow-sm p-8 rounded-3xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full pointer-events-none" />
              <form onSubmit={handleGenerate} className="space-y-5 relative z-10">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium ml-1">Your Name (Optional)</label>
                  <input
                    type="text"
                    value={creatorName}
                    onChange={(e) => setCreatorName(e.target.value)}
                    placeholder="e.g. Alex"
                    className="w-full px-5 py-3 rounded-2xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium ml-1">Who are you buying for?</label>
                  <input
                    required
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g. Jamie"
                    className="w-full px-5 py-3 rounded-2xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium ml-1">Recipient Email</label>
                  <input
                    required
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder="e.g. jamie@example.com"
                    className="w-full px-5 py-3 rounded-2xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none transition-all"
                  />
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full h-12"
                  disabled={createLinkMutation.isPending || !recipientName || !recipientEmail}
                >
                  {createLinkMutation.isPending ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending email...</>
                  ) : (
                    "Send Gift Brief"
                  )}
                </Button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Existing links */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold">Sent Gift Briefs</h2>

        {linksLoading ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
          </div>
        ) : links.length === 0 ? (
          <div className="border-dashed border-2 bg-transparent p-10 rounded-3xl text-center">
            <Sparkles className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground font-medium">No gift briefs sent yet</p>
            <p className="text-sm text-muted-foreground/70 mt-1">
              Send your first questionnaire above to get started.
            </p>
          </div>
        ) : (
          links.map((link) => {
            const isExpanded = activeLinkToken === link.token;
            const linkRecs = recommendations[link.token];

            return (
              <motion.div
                key={link.token}
                layout
                className="bg-white/60 border border-border/40 rounded-3xl overflow-hidden shadow-sm"
              >
                <div className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-lg">{link.recipientName}</span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                          link.isCompleted
                            ? "bg-green-100 text-green-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {link.isCompleted ? "✓ Completed" : "Pending"}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground truncate">{link.recipientEmail || "No email recorded"}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {link.isCompleted && (
                      <Button
                        size="sm"
                        variant={isExpanded ? "secondary" : "default"}
                        onClick={() => handleFindGifts(link.token)}
                        className="rounded-full gap-1.5"
                      >
                        <Gift className="w-3.5 h-3.5" />
                        Find Gifts
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Expanded gift recommendations */}
                <AnimatePresence>
                  {isExpanded && link.isCompleted && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden border-t border-border/30"
                    >
                      <div className="p-5 bg-secondary/20 space-y-4">
                        {/* Answers preview */}
                        {link.answers && Object.keys(link.answers).length > 0 && (
                          <div className="space-y-2">
                            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                              Their Preferences
                            </p>
                            <div className="space-y-1.5">
                              {Object.entries(link.answers as Record<string, string>).slice(0, 3).map(([q, a]) => (
                                <div key={q} className="bg-white/80 p-3 rounded-xl text-sm">
                                  <p className="text-muted-foreground text-xs mb-1">{q}</p>
                                  <p className="font-medium">{a}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Budget selector + generate */}
                        {!linkRecs && (
                          <div className="space-y-3">
                            <p className="text-sm font-semibold">What's your budget?</p>
                            <div className="flex flex-wrap gap-2">
                              {BUDGETS.map((b) => (
                                <button
                                  key={b.id}
                                  onClick={() => setSelectedBudget(b.id)}
                                  className={`px-4 py-2 rounded-full text-sm font-medium border-2 transition-all ${
                                    selectedBudget === b.id
                                      ? "bg-primary text-white border-primary"
                                      : "bg-white border-border text-foreground hover:border-primary/50"
                                  }`}
                                >
                                  {b.label}
                                </button>
                              ))}
                            </div>
                            <Button
                              onClick={() => handleRecommend(link.token)}
                              disabled={recommendMutation.isPending}
                              className="w-full gap-2"
                            >
                              {recommendMutation.isPending ? (
                                <><Loader2 className="w-4 h-4 animate-spin" /> Finding perfect gifts...</>
                              ) : (
                                <><Sparkles className="w-4 h-4" /> Find Gifts for {link.recipientName}</>
                              )}
                            </Button>
                          </div>
                        )}

                        {/* Results */}
                        {linkRecs && (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-semibold">
                                🎯 {linkRecs.persona} · Personalized gifts
                              </p>
                              <button
                                onClick={() =>
                                  setRecommendations((prev) => {
                                    const next = { ...prev };
                                    delete next[link.token];
                                    return next;
                                  })
                                }
                                className="text-xs text-muted-foreground hover:text-foreground"
                              >
                                Reset
                              </button>
                            </div>
                            <div className="space-y-2.5">
                              {linkRecs.suggestions?.map((s: any) => (
                                <div
                                  key={s.id}
                                  className="bg-white rounded-2xl p-4 flex gap-3 items-start shadow-sm"
                                >
                                  <span className="text-2xl shrink-0">{s.emoji}</span>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-semibold">{s.title}</p>
                                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                                      {s.whyItFits}
                                    </p>
                                    <p className="text-xs font-medium text-primary mt-1">{s.priceRange}</p>
                                  </div>
                                  <a
                                    href={s.amazonSearchUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="shrink-0 px-2.5 py-1.5 rounded-full bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-700 transition-colors"
                                  >
                                    Amazon
                                  </a>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })
        )}
      </div>
    </motion.div>
  );
}

export default function SurpriseLink() {
  return (
    <AuthGate
      featureName="Gift Brief"
      featureDescription="Sign in to email a gift questionnaire and discover better gift ideas from the replies."
    >
      <SurpriseLinkContent />
    </AuthGate>
  );
}
