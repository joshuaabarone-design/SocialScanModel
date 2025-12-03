import { useRoute, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ArrowLeft, Download, Share2, Brain, TrendingUp, Users, Sparkles, Loader2, CheckCircle2, AlertCircle, Clock, FileJson, FileText, ChevronDown } from "lucide-react";
import type { SearchResult, SearchResultData } from "@shared/schema";

export default function SearchResults() {
  const [, params] = useRoute("/results/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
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

  const handleDownloadJSON = () => {
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analysis-${result.targetName.replace(/\s+/g, '-')}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Downloaded", description: "JSON report saved to your device" });
  };

  const handleDownloadText = () => {
    const report = generateTextReport(result, data);
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analysis-${result.targetName.replace(/\s+/g, '-')}-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Downloaded", description: "Text report saved to your device" });
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({ title: "Link copied", description: "Share link copied to clipboard" });
  };

  const generateTextReport = (result: SearchResult, data: SearchResultData): string => {
    const lines = [
      "═══════════════════════════════════════════════════════════════",
      "                    PSYCHOLOGICAL PROFILE REPORT",
      "═══════════════════════════════════════════════════════════════",
      "",
      `Target: ${result.targetName}`,
      `Type: ${result.targetType}`,
      `Analysis Date: ${new Date(result.createdAt).toLocaleString()}`,
      `Confidence Score: ${data.confidence}%`,
      "",
      "───────────────────────────────────────────────────────────────",
      "PERSONALITY PROFILE",
      "───────────────────────────────────────────────────────────────",
      "",
    ];

    if (data.personality.type) {
      lines.push(`Personality Type: ${data.personality.type}`);
      lines.push("");
    }

    lines.push("Summary:");
    lines.push(data.personality.summary);
    lines.push("");
    lines.push("Traits:");
    data.personality.traits.forEach(trait => {
      lines.push(`  • ${trait.trait} (${trait.score}%): ${trait.description}`);
    });

    lines.push("");
    lines.push("───────────────────────────────────────────────────────────────");
    lines.push("BEHAVIORAL PATTERNS");
    lines.push("───────────────────────────────────────────────────────────────");
    lines.push("");
    lines.push("Social Activity:");
    lines.push(data.behavioral.socialActivity);
    lines.push("");
    lines.push("Lifestyle:");
    lines.push(data.behavioral.lifestyle);
    lines.push("");
    lines.push("Key Patterns:");
    data.behavioral.patterns.forEach(pattern => {
      lines.push(`  • ${pattern}`);
    });

    lines.push("");
    lines.push("───────────────────────────────────────────────────────────────");
    lines.push("HOBBIES & INTERESTS");
    lines.push("───────────────────────────────────────────────────────────────");
    lines.push("");
    data.hobbies.forEach(hobby => {
      lines.push(`  • ${hobby.name} (${hobby.confidence}% confidence)`);
    });

    if (data.demographics) {
      lines.push("");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("DEMOGRAPHICS");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("");
      if (data.demographics.ageRange) lines.push(`Age Range: ${data.demographics.ageRange}`);
      if (data.demographics.location) lines.push(`Location: ${data.demographics.location}`);
      if (data.demographics.occupation) lines.push(`Occupation: ${data.demographics.occupation}`);
    }

    lines.push("");
    lines.push("───────────────────────────────────────────────────────────────");
    lines.push("KEY INSIGHTS");
    lines.push("───────────────────────────────────────────────────────────────");
    lines.push("");
    data.insights.forEach((insight, i) => {
      lines.push(`${i + 1}. ${insight}`);
    });

    lines.push("");
    lines.push("═══════════════════════════════════════════════════════════════");
    lines.push("                         END OF REPORT");
    lines.push("═══════════════════════════════════════════════════════════════");

    return lines.join("\n");
  };

  const getBRSStatus = () => {
    if (!result.brsStatus) return null;
    if (result.brsStatus === 'success') {
      return { icon: CheckCircle2, label: 'Sent to BRS', color: 'text-green-500' };
    }
    if (result.brsStatus === 'error') {
      return { icon: AlertCircle, label: 'BRS Error', color: 'text-destructive' };
    }
    return { icon: Clock, label: 'Pending', color: 'text-yellow-500' };
  };

  const brsStatus = getBRSStatus();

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
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" data-testid="button-export">
                    <Download className="h-4 w-4 mr-2" />
                    Export
                    <ChevronDown className="h-3 w-3 ml-1" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleDownloadJSON} data-testid="button-export-json">
                    <FileJson className="h-4 w-4 mr-2" />
                    Download JSON
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleDownloadText} data-testid="button-export-text">
                    <FileText className="h-4 w-4 mr-2" />
                    Download Text Report
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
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
            <div className="flex items-center gap-6">
              {brsStatus && (
                <div className="text-right" data-testid="brs-status">
                  <div className="text-sm text-muted-foreground">BRS Status</div>
                  <div className={`flex items-center justify-end gap-1 font-medium ${brsStatus.color}`}>
                    <brsStatus.icon className="h-4 w-4" />
                    <span>{brsStatus.label}</span>
                  </div>
                  {result.brsError && (
                    <div className="text-xs text-destructive mt-1 max-w-[200px] truncate" title={result.brsError}>
                      {result.brsError}
                    </div>
                  )}
                </div>
              )}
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
