import { useState } from "react";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ArrowLeft, Search, Loader2, Brain, Upload, FileText, Facebook, Linkedin } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { SocialConnection } from "@shared/schema";

export default function AgentSearch() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [targetType, setTargetType] = useState<"person" | "entity">("person");
  const [targetName, setTargetName] = useState("");
  const [additionalInfo, setAdditionalInfo] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedConnection, setSelectedConnection] = useState<string>("");

  const { data: connections } = useQuery<SocialConnection[]>({
    queryKey: ["/api/social-connections"],
  });

  const searchMutation = useMutation({
    mutationFn: async (data: { targetType: string; targetName: string; additionalInfo?: string; file?: File; socialConnectionId?: string }) => {
      const formData = new FormData();
      formData.append('targetType', data.targetType);
      formData.append('targetName', data.targetName);
      if (data.additionalInfo) {
        formData.append('additionalInfo', data.additionalInfo);
      }
      if (data.file) {
        formData.append('file', data.file);
      }
      if (data.socialConnectionId) {
        formData.append('socialConnectionId', data.socialConnectionId);
      }

      const res = await fetch('/api/agent/search', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to execute search');
      }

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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File Too Large",
          description: "File size must be less than 5MB",
          variant: "destructive",
        });
        return;
      }
      setSelectedFile(file);
    }
  };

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
      file: selectedFile || undefined,
      socialConnectionId: selectedConnection || undefined,
    });
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform.toLowerCase()) {
      case "facebook":
        return <Facebook className="h-4 w-4" />;
      case "linkedin":
        return <Linkedin className="h-4 w-4" />;
      default:
        return null;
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
                onClick={() => setLocation("/connections")}
                data-testid="button-connections"
              >
                Connections
              </Button>
              <Button 
                variant="outline"
                onClick={() => setLocation("/agent-builder")}
                data-testid="button-agent-builder"
              >
                Agent Builder
              </Button>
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

              {connections && connections.length > 0 && (
                <div className="space-y-2">
                  <Label htmlFor="social-connection">Use Connected Account (Optional)</Label>
                  <Select value={selectedConnection} onValueChange={setSelectedConnection}>
                    <SelectTrigger id="social-connection" data-testid="select-connection">
                      <SelectValue placeholder="Select a connected account..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">None - Manual entry</SelectItem>
                      {connections.map((conn) => (
                        <SelectItem key={conn.id} value={conn.id}>
                          <div className="flex items-center gap-2">
                            {getPlatformIcon(conn.platform)}
                            <span className="capitalize">{conn.platform}</span>
                            {conn.username && <span className="text-muted-foreground">(@{conn.username})</span>}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Automatically fetch profile data from your connected social media account
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="file-upload">Upload Source File (Optional)</Label>
                <div className="border-2 border-dashed rounded-md p-6 hover-elevate active-elevate-2 transition-colors">
                  <input
                    id="file-upload"
                    type="file"
                    onChange={handleFileChange}
                    className="hidden"
                    accept=".txt,.md,.json,.csv"
                    data-testid="input-file-upload"
                  />
                  <label 
                    htmlFor="file-upload" 
                    className="flex flex-col items-center gap-2 cursor-pointer"
                  >
                    {selectedFile ? (
                      <>
                        <FileText className="h-8 w-8 text-primary" />
                        <div className="text-center">
                          <p className="font-medium">{selectedFile.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {(selectedFile.size / 1024).toFixed(2)} KB
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.preventDefault();
                            setSelectedFile(null);
                          }}
                        >
                          Remove File
                        </Button>
                      </>
                    ) : (
                      <>
                        <Upload className="h-8 w-8 text-muted-foreground" />
                        <div className="text-center">
                          <p className="font-medium">Click to upload a file</p>
                          <p className="text-xs text-muted-foreground">
                            Text, Markdown, JSON, or CSV (max 5MB)
                          </p>
                        </div>
                      </>
                    )}
                  </label>
                </div>
                <p className="text-xs text-muted-foreground">
                  The agent will extract text and use any URLs found as source citations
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
