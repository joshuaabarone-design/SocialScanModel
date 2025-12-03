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
import { 
  ArrowLeft, Download, Share2, Brain, TrendingUp, Users, Sparkles, 
  Loader2, CheckCircle2, AlertCircle, Clock, FileJson, FileText, ChevronDown,
  MessageSquare, Heart, Target, Scale, Zap, AlertTriangle,
  ThumbsUp, ThumbsDown, TrendingDown, Database, FileUp, Link, User, Lightbulb, Globe
} from "lucide-react";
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
    ];

    // Personality section
    lines.push("───────────────────────────────────────────────────────────────");
    lines.push("PERSONALITY PROFILE");
    lines.push("───────────────────────────────────────────────────────────────");
    lines.push("");
    if (data.personality.typeCode) {
      lines.push(`Personality Type: ${data.personality.typeCode}${data.personality.typeLabel ? ` - ${data.personality.typeLabel}` : ''}`);
    } else if (data.personality.type) {
      lines.push(`Personality Type: ${data.personality.type}`);
    }
    lines.push("");
    lines.push("Summary:");
    lines.push(data.personality.summary);
    lines.push("");
    lines.push("Traits:");
    data.personality.traits.forEach(trait => {
      lines.push(`  • ${trait.trait} (${trait.score}%): ${trait.description}`);
    });

    // Communication section
    if (data.communication) {
      lines.push("");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("COMMUNICATION STYLE");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("");
      lines.push(`Style: ${data.communication.style}`);
      lines.push(`Preferred Channels: ${data.communication.preferredChannels.join(', ')}`);
      lines.push("Strengths:");
      data.communication.strengths.forEach(s => lines.push(`  • ${s}`));
      lines.push("Challenges:");
      data.communication.challenges.forEach(c => lines.push(`  • ${c}`));
    }

    // Values section
    if (data.valuesAndMotivations) {
      lines.push("");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("VALUES & MOTIVATIONS");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("");
      lines.push("Core Values:");
      data.valuesAndMotivations.coreValues.forEach(v => lines.push(`  • ${v}`));
      lines.push("Primary Motivators:");
      data.valuesAndMotivations.primaryMotivators.forEach(m => lines.push(`  • ${m}`));
      lines.push("Goals:");
      data.valuesAndMotivations.goals.forEach(g => lines.push(`  • ${g}`));
    }

    // Strengths & Weaknesses
    if (data.strengthsAndWeaknesses) {
      lines.push("");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("STRENGTHS & WEAKNESSES");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("");
      lines.push("Strengths:");
      data.strengthsAndWeaknesses.strengths.forEach(s => {
        lines.push(`  • ${s.area}: ${s.description}`);
      });
      lines.push("Weaknesses:");
      data.strengthsAndWeaknesses.weaknesses.forEach(w => {
        lines.push(`  • ${w.area}: ${w.description}`);
      });
      lines.push("Growth Areas:");
      data.strengthsAndWeaknesses.growthAreas.forEach(g => lines.push(`  • ${g}`));
    }

    // Decision Making
    if (data.decisionMaking) {
      lines.push("");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("DECISION MAKING");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("");
      lines.push(`Style: ${data.decisionMaking.style}`);
      lines.push(`Risk Tolerance: ${data.decisionMaking.riskTolerance}`);
      lines.push("Influencing Factors:");
      data.decisionMaking.influencingFactors.forEach(f => lines.push(`  • ${f}`));
    }

    // Emotional Profile
    if (data.emotionalProfile) {
      lines.push("");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("EMOTIONAL PROFILE");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("");
      lines.push(`Emotional Intelligence: ${data.emotionalProfile.emotionalIntelligence}`);
      lines.push(`Stress Response: ${data.emotionalProfile.stressResponse}`);
      lines.push("Coping Mechanisms:");
      data.emotionalProfile.copingMechanisms.forEach(c => lines.push(`  • ${c}`));
      lines.push("Triggers:");
      data.emotionalProfile.triggers.forEach(t => lines.push(`  • ${t}`));
    }

    // Risk Factors
    if (data.riskFactors && data.riskFactors.length > 0) {
      lines.push("");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("RISK FACTORS");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("");
      data.riskFactors.forEach(rf => {
        lines.push(`  [${rf.severity.toUpperCase()}] ${rf.factor}: ${rf.description}`);
      });
    }

    // Behavioral patterns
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

    // Hobbies
    lines.push("");
    lines.push("───────────────────────────────────────────────────────────────");
    lines.push("HOBBIES & INTERESTS");
    lines.push("───────────────────────────────────────────────────────────────");
    lines.push("");
    data.hobbies.forEach(hobby => {
      lines.push(`  • ${hobby.name} (${hobby.confidence}% confidence)`);
    });

    // Demographics
    if (data.demographics) {
      lines.push("");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("DEMOGRAPHICS");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("");
      if (data.demographics.ageRange) lines.push(`Age Range: ${data.demographics.ageRange}`);
      if (data.demographics.location) lines.push(`Location: ${data.demographics.location}`);
      if (data.demographics.occupation) lines.push(`Occupation: ${data.demographics.occupation}`);
      if (data.demographics.education) lines.push(`Education: ${data.demographics.education}`);
      if (data.demographics.incomeRange) lines.push(`Income Range: ${data.demographics.incomeRange}`);
    }

    // Insights
    lines.push("");
    lines.push("───────────────────────────────────────────────────────────────");
    lines.push("KEY INSIGHTS");
    lines.push("───────────────────────────────────────────────────────────────");
    lines.push("");
    data.insights.forEach((insight, i) => {
      lines.push(`${i + 1}. ${insight}`);
    });

    // Data Sources
    if (data.dataSources && data.dataSources.length > 0) {
      lines.push("");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("DATA SOURCES");
      lines.push("───────────────────────────────────────────────────────────────");
      lines.push("");
      data.dataSources.forEach(source => {
        lines.push(`  [${source.type.toUpperCase()}] ${source.name}`);
        if (source.description) {
          lines.push(`    → ${source.description}`);
        }
      });
    }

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

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'high': return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'moderate': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      default: return 'bg-green-500/10 text-green-500 border-green-500/20';
    }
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
          {/* Header with personality code */}
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-4xl font-bold" data-testid="text-target-name">{result.targetName}</h1>
              <p className="text-muted-foreground capitalize mt-2">
                {result.targetType} Analysis
              </p>
            </div>
            <div className="flex items-center gap-6">
              {/* Personality Type Code - prominent display */}
              {(data.personality?.typeCode || data.personality?.type) && (
                <div className="text-center" data-testid="personality-type">
                  <div className="text-5xl font-bold text-primary tracking-wider">
                    {data.personality.typeCode || data.personality.type}
                  </div>
                  {data.personality.typeLabel && (
                    <div className="text-sm text-muted-foreground mt-1">
                      {data.personality.typeLabel}
                    </div>
                  )}
                </div>
              )}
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
                <div className="text-sm text-muted-foreground">Confidence</div>
                <div className="text-3xl font-bold text-primary" data-testid="text-confidence">
                  {data.confidence}%
                </div>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Main Column */}
            <div className="lg:col-span-2 space-y-6">
              {/* Personality Profile */}
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-6">
                  <Brain className="h-5 w-5 text-primary" />
                  <h2 className="text-2xl font-semibold">Personality Profile</h2>
                </div>
                
                <p className="text-muted-foreground leading-relaxed mb-6">{data.personality.summary}</p>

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

              {/* Communication Style */}
              {data.communication && (
                <Card className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <MessageSquare className="h-5 w-5 text-primary" />
                    <h2 className="text-2xl font-semibold">Communication Style</h2>
                  </div>
                  
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <div className="mb-4">
                        <div className="text-sm text-muted-foreground">Primary Style</div>
                        <div className="text-xl font-semibold">{data.communication.style}</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground mb-2">Preferred Channels</div>
                        <div className="flex flex-wrap gap-2">
                          {data.communication.preferredChannels.map((channel, i) => (
                            <Badge key={i} variant="secondary">{channel}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <div className="text-sm font-medium flex items-center gap-1 mb-2">
                          <ThumbsUp className="h-4 w-4 text-green-500" /> Strengths
                        </div>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          {data.communication.strengths.map((s, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="text-green-500">•</span> {s}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="text-sm font-medium flex items-center gap-1 mb-2">
                          <TrendingDown className="h-4 w-4 text-yellow-500" /> Challenges
                        </div>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          {data.communication.challenges.map((c, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="text-yellow-500">•</span> {c}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </Card>
              )}

              {/* Strengths & Weaknesses */}
              {data.strengthsAndWeaknesses && (
                <Card className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Scale className="h-5 w-5 text-primary" />
                    <h2 className="text-2xl font-semibold">Strengths & Weaknesses</h2>
                  </div>
                  
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <h3 className="font-medium flex items-center gap-2 mb-3">
                        <ThumbsUp className="h-4 w-4 text-green-500" /> Strengths
                      </h3>
                      <div className="space-y-3">
                        {data.strengthsAndWeaknesses.strengths.map((s, i) => (
                          <div key={i} className="p-3 bg-green-500/5 rounded-lg border border-green-500/10">
                            <div className="font-medium text-sm">{s.area}</div>
                            <div className="text-xs text-muted-foreground mt-1">{s.description}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h3 className="font-medium flex items-center gap-2 mb-3">
                        <ThumbsDown className="h-4 w-4 text-red-500" /> Weaknesses
                      </h3>
                      <div className="space-y-3">
                        {data.strengthsAndWeaknesses.weaknesses.map((w, i) => (
                          <div key={i} className="p-3 bg-red-500/5 rounded-lg border border-red-500/10">
                            <div className="font-medium text-sm">{w.area}</div>
                            <div className="text-xs text-muted-foreground mt-1">{w.description}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  {data.strengthsAndWeaknesses.growthAreas.length > 0 && (
                    <div className="mt-4 pt-4 border-t">
                      <h3 className="font-medium mb-2">Growth Areas</h3>
                      <div className="flex flex-wrap gap-2">
                        {data.strengthsAndWeaknesses.growthAreas.map((area, i) => (
                          <Badge key={i} variant="outline">{area}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              )}

              {/* Decision Making & Emotional Profile */}
              <div className="grid md:grid-cols-2 gap-6">
                {data.decisionMaking && (
                  <Card className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Target className="h-5 w-5 text-primary" />
                      <h2 className="text-xl font-semibold">Decision Making</h2>
                    </div>
                    
                    <div className="space-y-4">
                      <div>
                        <div className="text-sm text-muted-foreground">Style</div>
                        <div className="font-medium">{data.decisionMaking.style}</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">Risk Tolerance</div>
                        <Badge variant={
                          data.decisionMaking.riskTolerance.toLowerCase() === 'high' ? 'destructive' :
                          data.decisionMaking.riskTolerance.toLowerCase() === 'low' ? 'secondary' : 'default'
                        }>
                          {data.decisionMaking.riskTolerance}
                        </Badge>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground mb-2">Influencing Factors</div>
                        <ul className="text-sm space-y-1">
                          {data.decisionMaking.influencingFactors.map((f, i) => (
                            <li key={i} className="text-muted-foreground">• {f}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </Card>
                )}

                {data.emotionalProfile && (
                  <Card className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Heart className="h-5 w-5 text-primary" />
                      <h2 className="text-xl font-semibold">Emotional Profile</h2>
                    </div>
                    
                    <div className="space-y-4">
                      <div>
                        <div className="text-sm text-muted-foreground">Emotional Intelligence</div>
                        <Badge variant={
                          data.emotionalProfile.emotionalIntelligence.toLowerCase() === 'high' ? 'default' :
                          data.emotionalProfile.emotionalIntelligence.toLowerCase() === 'low' ? 'secondary' : 'outline'
                        }>
                          {data.emotionalProfile.emotionalIntelligence}
                        </Badge>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">Stress Response</div>
                        <p className="text-sm">{data.emotionalProfile.stressResponse}</p>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground mb-1">Coping Mechanisms</div>
                        <div className="flex flex-wrap gap-1">
                          {data.emotionalProfile.copingMechanisms.map((c, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">{c}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </Card>
                )}
              </div>

              {/* Behavioral Patterns */}
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  <h2 className="text-2xl font-semibold">Behavioral Patterns</h2>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold mb-2">Social Activity</h3>
                    <p className="text-sm text-muted-foreground">{data.behavioral.socialActivity}</p>
                  </div>
                  
                  <div>
                    <h3 className="font-semibold mb-2">Lifestyle</h3>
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

              {/* Risk Factors */}
              {data.riskFactors && data.riskFactors.length > 0 && (
                <Card className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <AlertTriangle className="h-5 w-5 text-yellow-500" />
                    <h2 className="text-2xl font-semibold">Risk Factors</h2>
                  </div>
                  
                  <div className="space-y-3">
                    {data.riskFactors.map((rf, index) => (
                      <div 
                        key={index} 
                        className={`p-4 rounded-lg border ${getSeverityColor(rf.severity)}`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium">{rf.factor}</span>
                          <Badge variant="outline" className={getSeverityColor(rf.severity)}>
                            {rf.severity}
                          </Badge>
                        </div>
                        <p className="text-sm opacity-80">{rf.description}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Values & Motivations */}
              {data.valuesAndMotivations && (
                <Card className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Zap className="h-5 w-5 text-primary" />
                    <h2 className="text-xl font-semibold">Values & Motivations</h2>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <div className="text-sm font-medium mb-2">Core Values</div>
                      <div className="flex flex-wrap gap-1">
                        {data.valuesAndMotivations.coreValues.map((v, i) => (
                          <Badge key={i} variant="secondary">{v}</Badge>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm font-medium mb-2">Motivators</div>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        {data.valuesAndMotivations.primaryMotivators.map((m, i) => (
                          <li key={i}>• {m}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="text-sm font-medium mb-2">Goals</div>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        {data.valuesAndMotivations.goals.map((g, i) => (
                          <li key={i}>• {g}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </Card>
              )}

              {/* Hobbies */}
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

              {/* Demographics */}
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
                    {data.demographics.education && (
                      <div>
                        <div className="text-sm text-muted-foreground">Education</div>
                        <div className="font-medium">{data.demographics.education}</div>
                      </div>
                    )}
                    {data.demographics.incomeRange && (
                      <div>
                        <div className="text-sm text-muted-foreground">Income Range</div>
                        <div className="font-medium">{data.demographics.incomeRange}</div>
                      </div>
                    )}
                  </div>
                </Card>
              )}

              {/* Key Insights */}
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

              {/* Data Sources */}
              {data.dataSources && data.dataSources.length > 0 && (
                <Card className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Database className="h-5 w-5 text-primary" />
                    <h2 className="text-xl font-semibold">Data Sources</h2>
                  </div>
                  
                  <div className="space-y-3">
                    {data.dataSources.map((source, index) => (
                      <div key={index} className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg">
                        <div className="mt-0.5">
                          {source.type === 'web' && <Globe className="h-4 w-4 text-cyan-500" />}
                          {source.type === 'file' && <FileUp className="h-4 w-4 text-blue-500" />}
                          {source.type === 'url' && <Link className="h-4 w-4 text-green-500" />}
                          {source.type === 'social' && <User className="h-4 w-4 text-purple-500" />}
                          {source.type === 'manual' && <FileText className="h-4 w-4 text-orange-500" />}
                          {source.type === 'inference' && <Lightbulb className="h-4 w-4 text-yellow-500" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm">{source.name}</div>
                          {source.description && (
                            <div className="text-xs text-muted-foreground mt-0.5">{source.description}</div>
                          )}
                        </div>
                        <Badge variant="outline" className="text-xs capitalize shrink-0">
                          {source.type}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
