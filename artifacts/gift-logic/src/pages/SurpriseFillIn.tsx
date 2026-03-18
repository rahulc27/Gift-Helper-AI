import { useState } from "react";
import { useParams } from "wouter";
import { motion } from "framer-motion";
import { Loader2, HeartHandshake, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetSurpriseLink, useSubmitSurprisePreferences } from "@workspace/api-client-react";

export default function SurpriseFillIn() {
  const { token } = useParams<{ token: string }>();
  
  const { data, isLoading, error } = useGetSurpriseLink(token || "");
  const submitMutation = useSubmitSurprisePreferences();

  // Simple static questions since schema just implies an array of strings in data
  const defaultQuestions = [
    "What's your favorite color palette?",
    "Coffee, Tea, or something else?",
    "If you had a free weekend, what are you doing?",
    "Are you a minimalist or a maximalist?"
  ];

  const [answers, setAnswers] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    
    submitMutation.mutate({
      token,
      data: { answers }
    });
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-4">
        <h2 className="text-3xl font-bold">Oops!</h2>
        <p className="text-muted-foreground">This link seems to be invalid or expired. Ask your friend for a new one!</p>
      </div>
    );
  }

  if (data.isCompleted || submitMutation.isSuccess) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex-1 flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-6 pt-20"
      >
        <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mb-4">
          <HeartHandshake className="w-12 h-12 text-primary" />
        </div>
        <h2 className="text-4xl font-display font-bold">All done!</h2>
        <p className="text-lg text-muted-foreground">
          Thanks, {data.recipientName}! Your preferences have been saved securely. Someone is plotting a great surprise for you. 😉
        </p>
      </motion.div>
    );
  }

  const questionsToAsk = data.questions?.length ? data.questions : defaultQuestions;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-2xl mx-auto pt-10"
    >
      <div className="text-center space-y-4 mb-10">
        <h1 className="text-3xl sm:text-4xl font-bold">Hey {data.recipientName}! 👋</h1>
        <p className="text-lg text-muted-foreground">
          {data.creatorName ? `${data.creatorName} wants` : 'Someone wants'} to get you something special. 
          Answer these quick questions to help them out!
        </p>
      </div>

      <div className="glass-card p-6 sm:p-10 rounded-3xl">
        <form onSubmit={handleSubmit} className="space-y-8">
          {questionsToAsk.map((q, idx) => (
            <div key={idx} className="space-y-3">
              <label className="text-lg font-medium block">
                {idx + 1}. {q}
              </label>
              <textarea
                required
                value={answers[q] || ""}
                onChange={(e) => setAnswers(prev => ({ ...prev, [q]: e.target.value }))}
                placeholder="Type your answer here..."
                className="w-full px-5 py-4 rounded-2xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none transition-all resize-none min-h-[100px]"
              />
            </div>
          ))}

          <Button 
            type="submit" 
            size="lg" 
            className="w-full h-14 text-lg mt-8"
            disabled={submitMutation.isPending || Object.keys(answers).length < questionsToAsk.length}
          >
            {submitMutation.isPending ? <Loader2 className="w-6 h-6 animate-spin" /> : "Submit Answers"}
          </Button>
        </form>
      </div>
    </motion.div>
  );
}
