import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Gift, Heart, Sparkles, ArrowRight, ExternalLink, Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetGiftRecommendations } from "@workspace/api-client-react";
import { getSessionId } from "@/lib/session";
import { useToast } from "@/hooks/use-toast";

type Step = 0 | 1 | 2 | 3 | 4;

const VIBES = [
  { id: "cozy", label: "Cozy & Comforting", emoji: "☕" },
  { id: "adventurous", label: "Adventurous", emoji: "🏕️" },
  { id: "romantic", label: "Romantic", emoji: "💌" },
  { id: "practical", label: "Practical & Useful", emoji: "🛠️" },
  { id: "luxury", label: "Treat Yourself", emoji: "✨" },
  { id: "creative", label: "Creative & Artsy", emoji: "🎨" },
];

const BUDGETS = [
  { id: "under-25", label: "Little something", range: "Under $25" },
  { id: "25-50", label: "Thoughtful gift", range: "$25 - $50" },
  { id: "50-100", label: "Generous", range: "$50 - $100" },
  { id: "100-plus", label: "Going all out", range: "$100+" },
];

export default function Home() {
  const [step, setStep] = useState<Step>(0);
  const [recipient, setRecipient] = useState("");
  const [vibe, setVibe] = useState("");
  const [budget, setBudget] = useState("");
  const { toast } = useToast();

  const recommendMutation = useGetGiftRecommendations();

  const handleNext = () => setStep((s) => (s + 1) as Step);
  const handleBack = () => setStep((s) => (s - 1) as Step);

  const handleSubmit = () => {
    setStep(4); // Move to loading/results step
    recommendMutation.mutate({
      data: {
        recipient,
        vibe,
        budget,
        sessionId: getSessionId(),
      }
    }, {
      onError: () => {
        toast({
          title: "Oops!",
          description: "We couldn't find recommendations. Let's try again.",
          variant: "destructive"
        });
        setStep(3); // Go back
      }
    });
  };

  const reset = () => {
    setStep(1);
    setRecipient("");
    setVibe("");
    setBudget("");
    recommendMutation.reset();
  };

  const pageVariants = {
    initial: { opacity: 0, y: 20, scale: 0.95 },
    in: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: "easeOut" } },
    out: { opacity: 0, y: -20, scale: 0.95, transition: { duration: 0.3, ease: "easeIn" } }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center w-full max-w-3xl mx-auto">
      <AnimatePresence mode="wait">
        
        {/* Landing Step */}
        {step === 0 && (
          <motion.div 
            key="step-0"
            variants={pageVariants}
            initial="initial"
            animate="in"
            exit="out"
            className="text-center flex flex-col items-center space-y-8"
          >
            <div className="relative">
              <div className="absolute -inset-4 bg-primary/20 blur-2xl rounded-full"></div>
              <div className="w-48 h-48 sm:w-64 sm:h-64 flex items-center justify-center relative z-10 drop-shadow-2xl">
                <span className="text-8xl sm:text-9xl select-none">🎁</span>
              </div>
            </div>
            
            <div className="space-y-4">
              <h1 className="text-5xl sm:text-6xl font-bold leading-tight">
                Gifting, <br className="sm:hidden" />
                <span className="text-gradient">perfected.</span>
              </h1>
              <p className="text-lg text-muted-foreground max-w-md mx-auto">
                Answer three simple questions, and let our AI find the most thoughtful, unique gifts curated just for them.
              </p>
            </div>

            <Button size="lg" onClick={handleNext} className="rounded-full pl-8 pr-6 group">
              Start Finding
              <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </motion.div>
        )}

        {/* Step 1: Who */}
        {step === 1 && (
          <motion.div 
            key="step-1"
            variants={pageVariants}
            initial="initial"
            animate="in"
            exit="out"
            className="w-full"
          >
            <div className="glass-card p-8 sm:p-12 rounded-3xl space-y-8">
              <div className="space-y-2">
                <p className="text-primary font-semibold text-sm uppercase tracking-wider">Step 1 of 3</p>
                <h2 className="text-3xl sm:text-4xl font-bold">Who are we spoiling?</h2>
                <p className="text-muted-foreground">Be descriptive! (e.g., "My mom who loves gardening" or "My best friend the foodie")</p>
              </div>

              <input
                type="text"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="e.g. My tech-obsessed brother..."
                className="w-full px-6 py-4 rounded-2xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none focus:ring-4 focus:ring-primary/10 text-lg transition-all"
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && recipient && handleNext()}
              />

              <div className="flex justify-between pt-4">
                <Button variant="ghost" onClick={() => setStep(0)}>Cancel</Button>
                <Button size="lg" disabled={!recipient.trim()} onClick={handleNext}>
                  Next <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Step 2: Vibe */}
        {step === 2 && (
          <motion.div 
            key="step-2"
            variants={pageVariants}
            initial="initial"
            animate="in"
            exit="out"
            className="w-full"
          >
            <div className="glass-card p-8 sm:p-12 rounded-3xl space-y-8">
              <div className="space-y-2">
                <p className="text-primary font-semibold text-sm uppercase tracking-wider">Step 2 of 3</p>
                <h2 className="text-3xl sm:text-4xl font-bold">What's the vibe?</h2>
                <p className="text-muted-foreground">Select the mood that fits the occasion best.</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {VIBES.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setVibe(v.id)}
                    className={`p-4 rounded-2xl border-2 text-left transition-all duration-300 ${
                      vibe === v.id 
                        ? 'border-primary bg-primary/5 shadow-md shadow-primary/10' 
                        : 'border-border/50 bg-white hover:border-primary/30 hover:bg-secondary/30'
                    }`}
                  >
                    <span className="text-2xl mb-2 block">{v.emoji}</span>
                    <span className="font-semibold">{v.label}</span>
                  </button>
                ))}
              </div>

              <div className="flex justify-between pt-4">
                <Button variant="ghost" onClick={handleBack}><ArrowLeft className="mr-2 w-4 h-4"/> Back</Button>
                <Button size="lg" disabled={!vibe} onClick={handleNext}>
                  Next <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Step 3: Budget */}
        {step === 3 && (
          <motion.div 
            key="step-3"
            variants={pageVariants}
            initial="initial"
            animate="in"
            exit="out"
            className="w-full"
          >
            <div className="glass-card p-8 sm:p-12 rounded-3xl space-y-8">
              <div className="space-y-2">
                <p className="text-primary font-semibold text-sm uppercase tracking-wider">Step 3 of 3</p>
                <h2 className="text-3xl sm:text-4xl font-bold">What's your budget?</h2>
                <p className="text-muted-foreground">We'll find the best options within this range.</p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {BUDGETS.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => setBudget(b.id)}
                    className={`p-5 rounded-2xl border-2 text-left transition-all duration-300 ${
                      budget === b.id 
                        ? 'border-primary bg-primary/5 shadow-md shadow-primary/10' 
                        : 'border-border/50 bg-white hover:border-primary/30 hover:bg-secondary/30'
                    }`}
                  >
                    <span className="block font-medium text-muted-foreground text-sm mb-1">{b.label}</span>
                    <span className="font-bold text-xl">{b.range}</span>
                  </button>
                ))}
              </div>

              <div className="flex justify-between pt-4">
                <Button variant="ghost" onClick={handleBack}><ArrowLeft className="mr-2 w-4 h-4"/> Back</Button>
                <Button size="lg" disabled={!budget} onClick={handleSubmit} className="bg-accent hover:bg-accent/90">
                  Find Gifts <Sparkles className="ml-2 w-4 h-4" />
                </Button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Step 4: Loading & Results */}
        {step === 4 && (
          <motion.div 
            key="step-4"
            variants={pageVariants}
            initial="initial"
            animate="in"
            exit="out"
            className="w-full max-w-4xl"
          >
            {recommendMutation.isPending ? (
              <div className="py-20 flex flex-col items-center justify-center space-y-6 text-center">
                <div className="relative w-24 h-24">
                  <div className="absolute inset-0 bg-primary/20 rounded-full animate-ping"></div>
                  <div className="absolute inset-2 bg-primary/40 rounded-full animate-pulse"></div>
                  <Gift className="absolute inset-0 m-auto w-10 h-10 text-primary animate-bounce" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-display font-bold">Curating magic...</h2>
                  <p className="text-muted-foreground">Our AI is analyzing hundreds of options to find the perfect match.</p>
                </div>
              </div>
            ) : recommendMutation.data ? (
              <div className="space-y-10">
                <div className="text-center space-y-4">
                  <span className="inline-block px-4 py-1.5 rounded-full bg-primary/10 text-primary font-medium text-sm">
                    Persona: {recommendMutation.data.persona}
                  </span>
                  <div>
                    <span
                      className={`inline-block px-4 py-1.5 rounded-full font-medium text-sm ${
                        recommendMutation.data.isAiGenerated
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-sky-100 text-sky-700"
                      }`}
                    >
                      {recommendMutation.data.isAiGenerated
                        ? "AI-generated suggestions"
                        : "Free curated suggestions"}
                    </span>
                  </div>
                  <h2 className="text-4xl font-bold">Perfect Matches Found</h2>
                  <p className="text-muted-foreground">
                    {recommendMutation.data.isAiGenerated
                      ? "We think they'll absolutely love these."
                      : "These are lightweight curated suggestions designed to keep the experience free to run."}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {recommendMutation.data.suggestions.map((gift, idx) => (
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      key={gift.id} 
                      className="glass-card rounded-3xl p-6 flex flex-col h-full relative overflow-hidden group"
                    >
                      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary/10 to-transparent rounded-bl-full -z-10 transition-transform group-hover:scale-110"></div>
                      
                      <div className="flex items-start justify-between mb-4">
                        <span className="text-4xl">{gift.emoji}</span>
                        <span className="font-semibold text-primary bg-primary/10 px-3 py-1 rounded-full text-sm">
                          {gift.priceRange}
                        </span>
                      </div>
                      
                      <h3 className="text-xl font-bold mb-2">{gift.title}</h3>
                      <p className="text-muted-foreground text-sm mb-4 flex-1">
                        {gift.description}
                      </p>
                      
                      <div className="bg-secondary/50 rounded-xl p-4 mb-6 relative">
                        <Heart className="absolute top-4 left-4 w-4 h-4 text-primary/50" />
                        <p className="text-sm text-foreground/80 pl-6 italic">
                          "{gift.whyItFits}"
                        </p>
                      </div>

                      <div className="mt-auto">
                        <a
                          href={gift.amazonSearchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block w-full text-center py-3 rounded-xl bg-gradient-to-r from-[#232F3E] to-[#131A22] text-white font-medium hover:shadow-lg hover:shadow-black/10 transition-all active:scale-[0.98]"
                        >
                          Shop on Amazon <ExternalLink className="inline-block ml-1 w-4 h-4" />
                        </a>
                      </div>
                    </motion.div>
                  ))}
                </div>
                
                <div className="flex justify-center pt-8">
                  <Button variant="outline" size="lg" onClick={reset}>
                    Start Over
                  </Button>
                </div>
              </div>
            ) : null}
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
