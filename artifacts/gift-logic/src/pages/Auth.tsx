import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { LogIn, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

type AuthMode = "login" | "register";

export default function Auth() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch(
        mode === "login" ? "/api/auth/login" : "/api/auth/register",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            email,
            password,
            ...(mode === "register"
              ? {
                  firstName: firstName || undefined,
                  lastName: lastName || undefined,
                }
              : {}),
          }),
        },
      );

      const data = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;

      if (!response.ok) {
        throw new Error(data?.error || "Authentication failed");
      }

      toast({
        title: mode === "login" ? "Signed in successfully" : "Account created",
      });
      navigate("/");
      window.location.reload();
    } catch (error) {
      toast({
        title: mode === "login" ? "Sign in failed" : "Registration failed",
        description:
          error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-md mx-auto"
    >
      <div className="glass-card rounded-3xl p-8 sm:p-10 space-y-6">
        <div className="text-center space-y-3">
          <p className="text-primary font-semibold text-sm uppercase tracking-wider">
            Account
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="text-muted-foreground">
            {mode === "login"
              ? "Sign in to manage your calendar and surprise links."
              : "Save your gift plans and unlock private features."}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-secondary/50 p-1">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
              mode === "login" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
              mode === "register" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                placeholder="First name"
                className="w-full px-4 py-3 rounded-xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none transition-all"
              />
              <input
                type="text"
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                placeholder="Last name"
                className="w-full px-4 py-3 rounded-xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none transition-all"
              />
            </div>
          )}

          <input
            required
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email address"
            className="w-full px-4 py-3 rounded-xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none transition-all"
          />

          <input
            required
            minLength={8}
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password (minimum 8 characters)"
            className="w-full px-4 py-3 rounded-xl bg-secondary/50 border-2 border-transparent focus:border-primary focus:bg-white focus:outline-none transition-all"
          />

          <Button
            type="submit"
            size="lg"
            className="w-full rounded-xl"
            disabled={isSubmitting}
          >
            {mode === "login" ? (
              <>
                <LogIn className="w-4 h-4 mr-2" />
                {isSubmitting ? "Signing In..." : "Sign In"}
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4 mr-2" />
                {isSubmitting ? "Creating Account..." : "Create Account"}
              </>
            )}
          </Button>
        </form>
      </div>
    </motion.div>
  );
}
