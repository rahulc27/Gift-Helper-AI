import { useAuth } from "@workspace/replit-auth-web";
import { motion } from "framer-motion";
import { Lock, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AuthGateProps {
  children: React.ReactNode;
  featureName?: string;
  featureDescription?: string;
}

export function AuthGate({
  children,
  featureName = "this feature",
  featureDescription = "Sign in to access this feature.",
}: AuthGateProps) {
  const { isAuthenticated, isLoading, login } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4"
      >
        <div className="relative mb-6">
          <div className="absolute -inset-4 bg-primary/10 blur-2xl rounded-full" />
          <div className="relative w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center">
            <Lock className="w-8 h-8 text-primary" />
          </div>
        </div>

        <h2 className="text-3xl font-bold mb-3">Sign in to access {featureName}</h2>
        <p className="text-muted-foreground text-lg mb-8 max-w-sm">{featureDescription}</p>

        <Button size="lg" onClick={login} className="rounded-full px-8 gap-2">
          <LogIn className="w-4 h-4" />
          Sign In
        </Button>

        <p className="text-sm text-muted-foreground mt-4">
          Your data is private and secure.
        </p>
      </motion.div>
    );
  }

  return <>{children}</>;
}
