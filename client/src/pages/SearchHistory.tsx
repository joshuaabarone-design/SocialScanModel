import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AppHeader } from "@/components/AppHeader";
import { Brain, Calendar, TrendingUp, Loader2, Plus } from "lucide-react";
import type { SearchResult } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

export default function SearchHistory() {
  const [, setLocation] = useLocation();

  const { data: results, isLoading } = useQuery<SearchResult[]>({
    queryKey: ["/api/search-results"],
  });

  return (
    <div className="min-h-screen bg-background">
      <AppHeader title="History" showBack showNav={false} />

      <main className="container max-w-4xl mx-auto px-4 py-8">
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold">Analysis History</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Previous psychological profiles and analyses
            </p>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : results && results.length > 0 ? (
            <div className="space-y-3">
              {results.map((result) => {
                const data = result.results as any;
                return (
                  <Card 
                    key={result.id} 
                    className="p-4 hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => setLocation(`/results/${result.id}`)}
                    data-testid={`result-card-${result.id}`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold truncate">{result.targetName}</h3>
                          <Badge variant="secondary" className="capitalize text-xs">
                            {result.targetType}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDistanceToNow(new Date(result.createdAt), { addSuffix: true })}
                          </div>
                          <div className="flex items-center gap-1">
                            <TrendingUp className="h-3 w-3" />
                            {data.confidence}% confidence
                          </div>
                          {data.personality?.type && (
                            <span className="text-primary">{data.personality.type}</span>
                          )}
                        </div>
                      </div>

                      <Button variant="ghost" size="sm" onClick={(e) => {
                        e.stopPropagation();
                        setLocation(`/results/${result.id}`);
                      }}>
                        View
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card className="p-8">
              <div className="text-center space-y-3">
                <Brain className="h-12 w-12 text-muted-foreground mx-auto" />
                <h3 className="text-lg font-semibold">No analyses yet</h3>
                <p className="text-muted-foreground text-sm max-w-sm mx-auto">
                  Run your first psychological analysis to see results here
                </p>
                <Button onClick={() => setLocation("/search")} size="sm" className="mt-2">
                  Start Analysis
                </Button>
              </div>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
