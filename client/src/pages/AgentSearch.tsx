import { useState } from "react";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ArrowLeft, Search, Loader2, Brain } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function AgentSearch() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [targetType, setTargetType] = useState<"person" | "entity">("person");
  const [targetName, setTargetName] = useState("");
  const [additionalInfo, setAdditionalInfo] = useState("");

  const searchMutation = useMutation({
    mutationFn: async (data: { targetType: string; targetName: string; additionalInfo?: string }) => {
      const res = await apiRequest("POST", "/api/agent/search", data);
      return await res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/search-results"] });
      toast({
        title: "Analysis Complete",
        description: "GPT agent has finished analyzing the target.",
      });
      setLocation(`/results/${data.id}`);
    },
    onError: (error: any) => {
      toast({
        title: "Analysis Failed",
        description: error.message || "Failed to execute agent search",
        variant: "destructive",
      });
    },
  });

  const handleSearch = () => {
    if (!targetName.trim()) {
      toast({
        title: "Missing Information",
        description: "Please enter a target name",
        variant: "destructive",
      });
      return;
    }

    searchMutation.mutate({
      targetType,
      targetName: targetName.trim(),
      additionalInfo: additionalInfo.trim() || undefined,
    });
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
                onClick={() => setLocation("/")}
                data-testid="button-back"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                  <Brain className="h-5 w-5 text-primary-foreground" />
                </div>
                <span className="font-bold text-xl">PsyProfile Agent</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline"
                onClick={() => setLocation("/history")}
                data-testid="button-history"
              >
                Search History
              </Button>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      <main className="container max-w-4xl mx-auto px-4 py-16">
        <div className="space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold">GPT Agent Search</h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              The AI agent retrieves configuration from Supabase and searches social media for psychological insights
            </p>
          </div>

          <Card className="p-8">
            <div className="space-y-6">
              <div className="space-y-3">
                <Label>Target Type</Label>
                <RadioGroup 
                  value={targetType} 
                  onValueChange={(value) => setTargetType(value as "person" | "entity")}
                  className="flex gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="person" id="person" data-testid="radio-person" />
                    <Label htmlFor="person" className="font-normal cursor-pointer">
                      Individual Person
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="entity" id="entity" data-testid="radio-entity" />
                    <Label htmlFor="entity" className="font-normal cursor-pointer">
                      Company/Brand
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label htmlFor="target-name">
                  {targetType === "person" ? "Person Name" : "Company/Brand Name"}
                </Label>
                <Input
                  id="target-name"
                  placeholder={targetType === "person" ? "e.g., John Doe" : "e.g., Tesla, Nike"}
                  value={targetName}
                  onChange={(e) => setTargetName(e.target.value)}
                  data-testid="input-target-name"
                />
                <p className="text-xs text-muted-foreground">
                  Enter the name of the {targetType} to analyze
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="additional-info">Additional Information (Optional)</Label>
                <Textarea
                  id="additional-info"
                  placeholder="Provide any additional context, social media handles, or specific aspects to focus on..."
                  value={additionalInfo}
                  onChange={(e) => setAdditionalInfo(e.target.value)}
                  rows={4}
                  data-testid="input-additional-info"
                />
                <p className="text-xs text-muted-foreground">
                  This helps the AI agent provide more targeted analysis
                </p>
              </div>

              <Button 
                className="w-full" 
                size="lg"
                onClick={handleSearch}
                disabled={searchMutation.isPending || !targetName.trim()}
                data-testid="button-execute-search"
              >
                {searchMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    AI Agent Analyzing...
                  </>
                ) : (
                  <>
                    <Search className="mr-2 h-5 w-5" />
                    Execute Agent Search
                  </>
                )}
              </Button>
            </div>
          </Card>

          <Card className="p-6 bg-muted/50">
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <Brain className="h-5 w-5 text-primary" />
                How It Works
              </h3>
              <ol className="space-y-2 text-sm text-muted-foreground list-decimal list-inside">
                <li>Agent retrieves its configuration (instructions) from Supabase Storage</li>
                <li>GPT processes the configuration and your input to build a search strategy</li>
                <li>AI analyzes publicly available information and social media patterns</li>
                <li>Results are compiled into a comprehensive psychological profile</li>
              </ol>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
