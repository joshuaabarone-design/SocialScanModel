import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ArrowLeft, Loader2, Sparkles, Download, Upload } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

interface AgentDefinition {
  name: string;
  description: string;
  systemPrompt: string;
  knowledgeScope?: string[];
  behaviorRules?: string[];
  tasks?: string[];
  risksAndLimits?: string[];
  meta?: {
    urlsFound: number;
    sourcesFetched: number;
    usedCache: boolean;
  };
}

export default function AgentBuilder() {
  const { toast } = useToast();
  const [documentText, setDocumentText] = useState("");
  const [generatedAgent, setGeneratedAgent] = useState<AgentDefinition | null>(null);

  const generateMutation = useMutation({
    mutationFn: async (data: { documentText: string }) => {
      const response = await apiRequest(
        'POST',
        '/api/agent/generate-definition',
        {
          documentText: data.documentText,
          saveToStorage: true,
        }
      );
      return await response.json();
    },
    onSuccess: (data: AgentDefinition) => {
      setGeneratedAgent(data);
      const sourcesMsg = data.meta 
        ? ` Found ${data.meta.urlsFound} URLs, fetched ${data.meta.sourcesFetched} sources${data.meta.usedCache ? ' (from cache)' : ''}.`
        : '';
      toast({
        title: "Agent Generated!",
        description: `Agent definition created and saved to storage.${sourcesMsg}`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Generation Failed",
        description: error.message || "Failed to generate agent definition",
        variant: "destructive",
      });
    },
  });

  const handleGenerate = () => {
    if (!documentText.trim()) {
      toast({
        title: "Missing Information",
        description: "Please paste your document text",
        variant: "destructive",
      });
      return;
    }

    generateMutation.mutate({ documentText });
  };

  const downloadConfig = () => {
    if (!generatedAgent) return;

    const configJson = JSON.stringify(generatedAgent, null, 2);
    const blob = new Blob([configJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'agent-config.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-primary" />
              <h1 className="text-2xl font-bold">Agent Builder</h1>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <Card className="p-6 mb-6">
          <div className="mb-6">
            <h2 className="text-xl font-semibold mb-2">Generate Agent from Document</h2>
            <p className="text-muted-foreground mb-3">
              Paste document text below to generate an AI agent definition. The system will extract URLs, 
              fetch source materials, and create a comprehensive agent configuration.
            </p>
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 mb-4">
              <p className="text-sm text-blue-600 dark:text-blue-400">
                <strong>Tip:</strong> For automatic updates, use Agent Forge to push configurations directly via the API endpoint.
              </p>
            </div>
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
              <p className="text-sm text-amber-600 dark:text-amber-500">
                <strong>Admin Only:</strong> This feature fetches URLs found in documents. Only process documents from trusted sources.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="documentText" data-testid="label-document">Document Text</Label>
              <Textarea
                id="documentText"
                data-testid="textarea-document"
                value={documentText}
                onChange={(e) => setDocumentText(e.target.value)}
                placeholder="Paste your document text here..."
                className="min-h-[200px]"
                disabled={generateMutation.isPending}
              />
            </div>

            <Button
              onClick={handleGenerate}
              disabled={generateMutation.isPending || !documentText.trim()}
              className="w-full"
              data-testid="button-generate"
            >
              {generateMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating Agent...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate Agent Definition
                </>
              )}
            </Button>
          </div>
        </Card>

        {generatedAgent && (
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold" data-testid="text-agent-name">
                {generatedAgent.name}
              </h3>
              <Button
                variant="outline"
                size="sm"
                onClick={downloadConfig}
                data-testid="button-download"
              >
                <Download className="mr-2 h-4 w-4" />
                Download Config
              </Button>
            </div>

            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium">Description</Label>
                <p className="text-sm text-muted-foreground" data-testid="text-description">
                  {generatedAgent.description}
                </p>
              </div>

              {generatedAgent.meta && (
                <div className="bg-muted/50 rounded-lg p-4">
                  <Label className="text-sm font-medium mb-2 block">Source Analysis</Label>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">URLs Found</p>
                      <p className="font-semibold" data-testid="text-urls-found">{generatedAgent.meta.urlsFound}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Sources Fetched</p>
                      <p className="font-semibold" data-testid="text-sources-fetched">{generatedAgent.meta.sourcesFetched}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Cache Status</p>
                      <p className="font-semibold" data-testid="text-cache-status">
                        {generatedAgent.meta.usedCache ? 'Used Cache' : 'Newly Fetched'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <Label className="text-sm font-medium">System Prompt</Label>
                <Textarea
                  value={generatedAgent.systemPrompt}
                  readOnly
                  className="min-h-[200px] font-mono text-xs"
                  data-testid="textarea-systemprompt"
                />
              </div>

              {generatedAgent.knowledgeScope && generatedAgent.knowledgeScope.length > 0 && (
                <div>
                  <Label className="text-sm font-medium">Knowledge Scope</Label>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                    {generatedAgent.knowledgeScope.map((item, i) => (
                      <li key={i} data-testid={`text-knowledge-${i}`}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {generatedAgent.behaviorRules && generatedAgent.behaviorRules.length > 0 && (
                <div>
                  <Label className="text-sm font-medium">Behavior Rules</Label>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                    {generatedAgent.behaviorRules.map((item, i) => (
                      <li key={i} data-testid={`text-behavior-${i}`}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {generatedAgent.tasks && generatedAgent.tasks.length > 0 && (
                <div>
                  <Label className="text-sm font-medium">Tasks</Label>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                    {generatedAgent.tasks.map((item, i) => (
                      <li key={i} data-testid={`text-task-${i}`}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {generatedAgent.risksAndLimits && generatedAgent.risksAndLimits.length > 0 && (
                <div>
                  <Label className="text-sm font-medium">Risks & Limits</Label>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                    {generatedAgent.risksAndLimits.map((item, i) => (
                      <li key={i} data-testid={`text-risk-${i}`}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="mt-6 p-4 bg-muted rounded-md">
              <p className="text-sm text-muted-foreground">
                This agent definition has been saved and is now active.
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                The agent will use these instructions when performing searches.
              </p>
            </div>
          </Card>
        )}

        <Card className="p-6 mt-6">
          <h3 className="font-semibold mb-2">How It Works</h3>
          <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
            <li>Paste your document text above (or use Agent Forge for automatic updates)</li>
            <li>Click "Generate Agent Definition" to analyze the content with GPT</li>
            <li>GPT will extract the purpose, methods, tasks, and rules from your document</li>
            <li>A comprehensive agent configuration is automatically created and saved</li>
            <li>The agent will use these instructions when analyzing targets</li>
          </ol>
          <div className="mt-4 p-3 bg-muted/50 rounded-lg">
            <p className="text-sm font-medium mb-1">Agent Forge Integration</p>
            <p className="text-xs text-muted-foreground">
              Configure Agent Forge to POST to <code className="bg-background px-1 py-0.5 rounded">/api/agent/push</code> with your agent configuration.
              Include the API key in the <code className="bg-background px-1 py-0.5 rounded">X-API-Key</code> header.
            </p>
          </div>
        </Card>
      </main>
    </div>
  );
}
