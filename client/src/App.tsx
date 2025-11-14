import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import AgentSearch from "@/pages/AgentSearch";
import SearchResults from "@/pages/SearchResults";
import SearchHistory from "@/pages/SearchHistory";
import AgentBuilder from "@/pages/AgentBuilder";
import Connections from "@/pages/Connections";
import Privacy from "@/pages/Privacy";
import Terms from "@/pages/Terms";
import DataDeletion from "@/pages/DataDeletion";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={AgentSearch} />
      <Route path="/search" component={AgentSearch} />
      <Route path="/results/:id" component={SearchResults} />
      <Route path="/history" component={SearchHistory} />
      <Route path="/agent-builder" component={AgentBuilder} />
      <Route path="/connections" component={Connections} />
      <Route path="/privacy" component={Privacy} />
      <Route path="/terms" component={Terms} />
      <Route path="/data-deletion" component={DataDeletion} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
