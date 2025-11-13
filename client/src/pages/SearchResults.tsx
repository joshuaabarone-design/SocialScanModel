import { useRoute, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ArrowLeft, Download, Share2, Brain, TrendingUp, Users, Sparkles, Loader2 } from "lucide-react";
import type { SearchResult, SearchResultData } from "@shared/schema";

export default function SearchResults() {
  const [, params] = useRoute("/results/:id");
  const [, setLocation] = useLocation();
  const resultId = params?.id;

  const { data: result, isLoading, error } = useQuery<SearchResult>({
    queryKey: ["/api/search-results", resultId],
    enabled: !!resultId,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
          <p className="text-muted-foreground">Loading analysis results...</p>
        </div>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="p-8 max-w-md">
          <div className="text-center space-y-4">
            <h2 className="text-2xl font-bold">Results Not Found</h2>
            <p className="text-muted-foreground">The requested analysis could not be found.</p>
            <Button onClick={() => setLocation("/search")}>
              Back to Search
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const data = result.results as SearchResultData;

  const handleDownload = () => {
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analysis-${result.targetName}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    console.log("Link copied to clipboard");
  };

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
                <span className="font-bold text-xl">Analysis Results</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleShare}
                data-testid="button-share"
              >
                <Share2 className="h-4 w-4 mr-2" />
                Share
              </Button>
              <Button 
                size="sm"
                onClick={handleDownload}
                data-testid="button-download"
              >
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      <main className="container max-w-7xl mx-auto px-4 py-8">
        <div className="space-y-8">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-4xl font-bold" data-testid="text-target-name">{result.targetName}</h1>
              <p className="text-muted-foreground capitalize mt-2">
                {result.targetType} Analysis
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-sm text-muted-foreground">Confidence Score</div>
                <div className="text-3xl font-bold text-primary" data-testid="text-confidence">
                  {data.confidence}%
                </div>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-6">
                  <Brain className="h-5 w-5 text-primary" />
                  <h2 className="text-2xl font-semibold">Personality Profile</h2>
                </div>
                
                <div className="space-y-4 mb-6">
                  {data.personality.type && (
                    <div className="p-4 bg-primary/10 rounded-lg">
                      <div className="text-sm text-muted-foreground">Personality Type</div>
                      <div className="text-2xl font-bold text-primary">{data.personality.type}</div>
                    </div>
                  )}
                  
                  <p className="text-muted-foreground leading-relaxed">{data.personality.summary}</p>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold">Trait Analysis</h3>
                  {data.personality.traits.map((trait, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{trait.trait}</span>
                        <span className="text-sm text-muted-foreground">{trait.score}%</span>
                      </div>
                      <div className="h-3 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all duration-500"
                          style={{ width: `${trait.score}%` }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">{trait.description}</p>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  <h2 className="text-2xl font-semibold">Behavioral Patterns</h2>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold mb-2">Activity Patterns</h3>
                    <p className="text-sm text-muted-foreground">{data.behavioral.socialActivity}</p>
                  </div>
                  
                  <div>
                    <h3 className="font-semibold mb-2">Lifestyle Indicators</h3>
                    <p className="text-sm text-muted-foreground">{data.behavioral.lifestyle}</p>
                  </div>

                  <div>
                    <h3 className="font-semibold mb-2">Key Patterns</h3>
                    <ul className="space-y-2">
                      {data.behavioral.patterns.map((pattern, index) => (
                        <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
                          <span className="text-primary mt-1">•</span>
                          <span>{pattern}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Card>
            </div>

            <div className="space-y-8">
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Users className="h-5 w-5 text-primary" />
                  <h2 className="text-xl font-semibold">Hobbies & Interests</h2>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {data.hobbies.map((hobby, index) => (
                    <Badge 
                      key={index} 
                      variant="secondary" 
                      className="px-3 py-1.5"
                      data-testid={`hobby-${index}`}
                    >
                      {hobby.name} ({hobby.confidence}%)
                    </Badge>
                  ))}
                </div>
              </Card>

              {data.demographics && (
                <Card className="p-6">
                  <h2 className="text-xl font-semibold mb-4">Demographics</h2>
                  
                  <div className="space-y-3">
                    {data.demographics.ageRange && (
                      <div>
                        <div className="text-sm text-muted-foreground">Age Range</div>
                        <div className="font-medium">{data.demographics.ageRange}</div>
                      </div>
                    )}
                    {data.demographics.location && (
                      <div>
                        <div className="text-sm text-muted-foreground">Location</div>
                        <div className="font-medium">{data.demographics.location}</div>
                      </div>
                    )}
                    {data.demographics.occupation && (
                      <div>
                        <div className="text-sm text-muted-foreground">Occupation</div>
                        <div className="font-medium">{data.demographics.occupation}</div>
                      </div>
                    )}
                  </div>
                </Card>
              )}

              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="h-5 w-5 text-primary" />
                  <h2 className="text-xl font-semibold">Key Insights</h2>
                </div>
                
                <ul className="space-y-3">
                  {data.insights.map((insight, index) => (
                    <li key={index} className="text-sm flex items-start gap-2">
                      <span className="text-primary mt-1 flex-shrink-0">•</span>
                      <span className="text-muted-foreground">{insight}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
