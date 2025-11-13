import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ArrowLeft, Brain, Calendar, TrendingUp, Loader2 } from "lucide-react";
import type { SearchResult } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

export default function SearchHistory() {
  const [, setLocation] = useLocation();

  const { data: results, isLoading } = useQuery<SearchResult[]>({
    queryKey: ["/api/search-results"],
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b sticky top-0 bg-background/95 backdrop-blur-sm z-50">
        <div className="container max-w-7xl mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => setLocation("/search")}
                data-testid="button-back"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                  <Brain className="h-5 w-5 text-primary-foreground" />
                </div>
                <span className="font-bold text-xl">Search History</span>
              </div>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="container max-w-7xl mx-auto px-4 py-8">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold">Analysis History</h1>
              <p className="text-muted-foreground mt-2">
                View all your previous agent searches and analyses
              </p>
            </div>
            <Button onClick={() => setLocation("/search")} data-testid="button-new-search">
              New Search
            </Button>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center space-y-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
                <p className="text-muted-foreground">Loading search history...</p>
              </div>
            </div>
          ) : results && results.length > 0 ? (
            <div className="grid gap-4">
              {results.map((result) => {
                const data = result.results as any;
                return (
                  <Card 
                    key={result.id} 
                    className="p-6 hover-elevate transition-all cursor-pointer"
                    onClick={() => setLocation(`/results/${result.id}`)}
                    data-testid={`result-card-${result.id}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-xl font-semibold">{result.targetName}</h3>
                          <Badge variant="secondary" className="capitalize">
                            {result.targetType}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center gap-6 text-sm text-muted-foreground mb-4">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            {formatDistanceToNow(new Date(result.createdAt), { addSuffix: true })}
                          </div>
                          <div className="flex items-center gap-2">
                            <TrendingUp className="h-4 w-4" />
                            Confidence: {data.confidence}%
                          </div>
                        </div>

                        {data.personality?.type && (
                          <div className="text-sm">
                            <span className="text-muted-foreground">Personality Type:</span>{" "}
                            <span className="font-medium text-primary">{data.personality.type}</span>
                          </div>
                        )}
                      </div>

                      <Button variant="outline" size="sm" onClick={(e) => {
                        e.stopPropagation();
                        setLocation(`/results/${result.id}`);
                      }}>
                        View Details
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card className="p-12">
              <div className="text-center space-y-4">
                <Brain className="h-16 w-16 text-muted-foreground mx-auto" />
                <h3 className="text-2xl font-semibold">No Search History</h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                  You haven't performed any agent searches yet. Start by executing your first search.
                </p>
                <Button onClick={() => setLocation("/search")} className="mt-4">
                  Execute First Search
                </Button>
              </div>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
