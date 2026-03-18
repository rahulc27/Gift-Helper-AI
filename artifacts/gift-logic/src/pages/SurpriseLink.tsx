import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Copy, CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCreateSurpriseLink } from "@workspace/api-client-react";
import { getSessionId } from "@/lib/session";
import { useToast } from "@/hooks/use-toast";

export default function SurpriseLink() {
  const [creatorName, setCreatorName] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [copied, setCopied] = useState(false);
  
  const { toast } = useToast();
  const createLinkMutation = useCreateSurpriseLink();

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    createLinkMutation.mutate({
      data: {
        creatorName,
        recipientName,
        sessionId: getSessionId()
      }
    });
  };

  const handleCopy = () => {
    if (createLinkMutation.data?.url) {
      // Mocking full URL since API returns relative usually
      const fullUrl = `${window.location.origin}${createLinkMutation.data.url}`;
      navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      toast({ title: "Link copied to clipboard!" });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-2xl mx-auto space-y-8 flex flex-col items-center pt-10"
    >
      <div className="text-center space-y-4 mb-8">
        <div className="relative inline-block">
          <div className="absolute -inset-4 bg-primary/20 blur-xl rounded-full"></div>
          <div className="relative inline-flex items-center justify-center p-4 bg-white shadow-xl shadow-primary/10 rounded-full mb-2">
            <Sparkles className="w-10 h-10 text-primary" />
          </div>
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold">Surprise-Safe Insights</h1>
        <p className="text-muted-foreground text-lg max-w-lg mx-auto">
          Send a stealthy link to a friend to sneakily gather their preferences without ruining the surprise.
        </p>
      </div>

      <div className="w-full glass-card p-8 sm:p-12 rounded-[2rem] relative overflow-hidden">
        {/* Decorative corner */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full pointer-events-none" />

        {!createLinkMutation.data ? (
          <form onSubmit={handleGenerate} className="space-y-6 relative z-10">
            <div className="space-y-1.5">
              <label className="text-sm font-medium ml-1">Your Name (Optional)</label>
              <input
                type="text"
                value={creatorName}
                onChange={(e) => setCreatorName(e.target.value)}
                placeholder="e.g. Alex"
                className="w-full px-5 py-4 rounded-2xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none transition-all text-lg"
              />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-sm font-medium ml-1">Who are you surprising?</label>
              <input
                required
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g. Jamie"
                className="w-full px-5 py-4 rounded-2xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none transition-all text-lg"
              />
            </div>

            <Button 
              type="submit" 
              size="lg"
              className="w-full text-lg h-14 mt-4"
              disabled={createLinkMutation.isPending || !recipientName}
            >
              {createLinkMutation.isPending ? "Generating magic link..." : "Create Secret Link"}
            </Button>
          </form>
        ) : (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-6 relative z-10 py-4"
          >
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            
            <h3 className="text-2xl font-bold">Link Generated!</h3>
            <p className="text-muted-foreground">
              Send this to {recipientName}. When they fill it out, you'll know exactly what to get them.
            </p>

            <div className="bg-secondary/50 p-4 rounded-2xl border flex items-center gap-4 break-all text-left">
              <code className="text-sm text-foreground flex-1 select-all font-mono">
                {window.location.origin}{createLinkMutation.data.url}
              </code>
            </div>

            <div className="flex gap-4 pt-4">
              <Button 
                onClick={handleCopy} 
                className="flex-1 h-14 text-lg" 
                variant={copied ? "secondary" : "default"}
              >
                {copied ? <><CheckCircle2 className="w-5 h-5 mr-2"/> Copied!</> : <><Copy className="w-5 h-5 mr-2"/> Copy Link</>}
              </Button>
              <Button 
                onClick={() => createLinkMutation.reset()}
                variant="outline" 
                className="h-14 px-6"
              >
                Make Another
              </Button>
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
