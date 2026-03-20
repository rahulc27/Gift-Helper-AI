import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@workspace/auth-web";

import { AppLayout } from "@/components/layout/AppLayout";
import Home from "@/pages/Home";
import Calendar from "@/pages/Calendar";
import CardGenerator from "@/pages/CardGenerator";
import Auth from "@/pages/Auth";
import SurpriseLink from "@/pages/SurpriseLink";
import SurpriseFillIn from "@/pages/SurpriseFillIn";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/auth" component={Auth} />
        <Route path="/calendar" component={Calendar} />
        <Route path="/card-generator" component={CardGenerator} />
        <Route path="/surprise" component={SurpriseLink} />
        <Route path="/surprise/:token" component={SurpriseFillIn} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
