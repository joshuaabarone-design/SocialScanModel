import { useState } from "react";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Search, Loader2, Brain, Upload, FileText, Facebook, Linkedin, History, Link2 } from "lucide-react";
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
        description: "Psychological profile has been generated successfully.",
      });
      setLocation(`/results/${data.id}`);
    },
    onError: (error: any) => {
      toast({
        title: "Analysis Failed",
        description: error.message || "Failed to execute analysis",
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
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
                <Brain className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="font-bold text-xl hidden sm:inline">PsyProfile</span>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="ghost"
                size="sm"
                onClick={() => setLocation("/connections")}
                data-testid="button-connections"
              >
                <Link2 className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Connections</span>
              </Button>
              <Button 
                variant="ghost"
                size="sm"
                onClick={() => setLocation("/history")}
                data-testid="button-history"
              >
                <History className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">History</span>
              </Button>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      <main className="container max-w-2xl mx-auto px-4 py-12">
        <div className="space-y-8">
          <div className="text-center space-y-3">
            <h1 className="text-3xl font-bold tracking-tight">Psychological Profiling</h1>
            <p className="text-muted-foreground">
              AI-powered behavioral analysis and personality insights
            </p>
          </div>

          <Card className="p-6">
            <div className="space-y-5">
              <div className="space-y-3">
                <Label className="text-sm font-medium">Target Type</Label>
                <RadioGroup 
                  value={targetType} 
                  onValueChange={(value) => setTargetType(value as "person" | "entity")}
                  className="flex gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="person" id="person" data-testid="radio-person" />
                    <Label htmlFor="person" className="font-normal cursor-pointer text-sm">
                      Individual
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="entity" id="entity" data-testid="radio-entity" />
                    <Label htmlFor="entity" className="font-normal cursor-pointer text-sm">
                      Company / Brand
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label htmlFor="target-name" className="text-sm font-medium">
                  {targetType === "person" ? "Name" : "Company Name"}
                </Label>
                <Input
                  id="target-name"
                  placeholder={targetType === "person" ? "e.g., John Doe" : "e.g., Tesla, Nike"}
                  value={targetName}
                  onChange={(e) => setTargetName(e.target.value)}
                  data-testid="input-target-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="additional-info" className="text-sm font-medium">
                  Additional Context
                  <span className="text-muted-foreground font-normal ml-1">(optional)</span>
                </Label>
                <Textarea
                  id="additional-info"
                  placeholder="Social media handles, specific aspects to analyze, background info..."
                  value={additionalInfo}
                  onChange={(e) => setAdditionalInfo(e.target.value)}
                  rows={3}
                  className="resize-none"
                  data-testid="input-additional-info"
                />
              </div>

              {connections && connections.length > 0 && (
                <div className="space-y-2">
                  <Label htmlFor="social-connection" className="text-sm font-medium">
                    Connected Account
                    <span className="text-muted-foreground font-normal ml-1">(optional)</span>
                  </Label>
                  <Select value={selectedConnection || undefined} onValueChange={setSelectedConnection}>
                    <SelectTrigger id="social-connection" data-testid="select-connection">
                      <SelectValue placeholder="Select account to include" />
                    </SelectTrigger>
                    <SelectContent>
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
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="file-upload" className="text-sm font-medium">
                  Source File
                  <span className="text-muted-foreground font-normal ml-1">(optional)</span>
                </Label>
                <div className="border border-dashed rounded-lg p-4 hover:border-primary/50 transition-colors">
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
                    className="flex items-center gap-3 cursor-pointer"
                  >
                    {selectedFile ? (
                      <>
                        <FileText className="h-5 w-5 text-primary flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{selectedFile.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {(selectedFile.size / 1024).toFixed(1)} KB
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.preventDefault();
                            setSelectedFile(null);
                          }}
                        >
                          Remove
                        </Button>
                      </>
                    ) : (
                      <>
                        <Upload className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                        <div className="flex-1">
                          <p className="text-sm">Upload a file</p>
                          <p className="text-xs text-muted-foreground">
                            TXT, MD, JSON, or CSV (max 5MB)
                          </p>
                        </div>
                      </>
                    )}
                  </label>
                </div>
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
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Search className="mr-2 h-4 w-4" />
                    Analyze
                  </>
                )}
              </Button>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
