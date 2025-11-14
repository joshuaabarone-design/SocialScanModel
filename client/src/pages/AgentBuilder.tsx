import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ArrowLeft, FileText, Loader2, Sparkles, Download, RefreshCw } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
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
  const [bucketName, setBucketName] = useState("Source Files");
  const [filePath, setFilePath] = useState("WP Investigation People on Social Media.docx");
  const [generatedAgent, setGeneratedAgent] = useState<AgentDefinition | null>(null);

  // List all buckets
  const { data: bucketsData, refetch: refetchBuckets, isLoading: bucketsLoading } = useQuery<{ buckets: Array<{ name: string; id: string }> }>({
    queryKey: ['/api/supabase/buckets'],
    enabled: false,
  });

  // List files in bucket
  const { data: filesData, refetch: refetchFiles, isLoading: filesLoading } = useQuery<{ files: Array<{ name: string; id: string }> }>({
    queryKey: [`/api/supabase/buckets/${encodeURIComponent(bucketName)}/files`],
    enabled: false,
  });

  const generateMutation = useMutation({
    mutationFn: async (data: { bucketName: string; filePath: string }) => {
      const response = await apiRequest(
        'POST',
        '/api/agent/generate-definition',
        {
          bucketName: data.bucketName,
          filePath: data.filePath,
          saveToSupabase: true,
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
        description: `Agent definition created and saved to Supabase.${sourcesMsg}`,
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
    if (!bucketName.trim() || !filePath.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide both bucket name and file path",
        variant: "destructive",
      });
      return;
    }

    generateMutation.mutate({ bucketName, filePath });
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
            <h2 className="text-xl font-semibold mb-2">Auto-Generate Agent from Document</h2>
            <p className="text-muted-foreground mb-3">
              Upload a Word document to Supabase Storage, then generate an AI agent definition automatically using GPT.
              The system will extract URLs from the document, fetch and cache source materials, and use both to create a comprehensive agent.
            </p>
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
              <p className="text-sm text-amber-600 dark:text-amber-500">
                <strong>Admin Only:</strong> This feature fetches URLs found in documents. Only process documents from trusted sources you control.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label htmlFor="bucketName" data-testid="label-bucket">Supabase Bucket Name</Label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => refetchBuckets()}
                  data-testid="button-list-buckets"
                  type="button"
                  disabled={bucketsLoading}
                >
                  {bucketsLoading ? (
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3 w-3 mr-1" />
                  )}
                  Show Buckets
                </Button>
              </div>
              <Input
                id="bucketName"
                data-testid="input-bucket"
                value={bucketName}
                onChange={(e) => setBucketName(e.target.value)}
                placeholder="agent-configs"
                disabled={generateMutation.isPending}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Click "Show Buckets" to see available storage buckets
              </p>
              
              {bucketsData && bucketsData.buckets && (
                <div className="mt-2 p-2 bg-muted/50 rounded text-xs">
                  <p className="font-semibold mb-1">Available Buckets:</p>
                  {bucketsData.buckets.length > 0 ? (
                    <ul className="space-y-1">
                      {bucketsData.buckets.map((bucket: any, idx: number) => (
                        <li key={idx} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setBucketName(bucket.name)}
                            className="text-primary hover:underline text-left font-mono"
                          >
                            {bucket.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground">No buckets found</p>
                  )}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label htmlFor="filePath" data-testid="label-filepath">Document File Path</Label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => refetchFiles()}
                  data-testid="button-list-files"
                  type="button"
                  disabled={filesLoading}
                >
                  {filesLoading ? (
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3 w-3 mr-1" />
                  )}
                  Show Files
                </Button>
              </div>
              <Input
                id="filePath"
                data-testid="input-filepath"
                value={filePath}
                onChange={(e) => setFilePath(e.target.value)}
                placeholder="WP Investigation People on Social Media.docx"
                disabled={generateMutation.isPending}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Standard agent document file
              </p>
              
              {filesData && filesData.files && (
                <div className="mt-2 p-2 bg-muted/50 rounded text-xs">
                  <p className="font-semibold mb-1">Files in "{bucketName}":</p>
                  {filesData.files.length > 0 ? (
                    <ul className="space-y-1">
                      {filesData.files.map((file: any, idx: number) => (
                        <li key={idx} className="flex items-center gap-2">
                          <FileText className="h-3 w-3" />
                          <button
                            type="button"
                            onClick={() => setFilePath(file.name)}
                            className="text-primary hover:underline text-left"
                          >
                            {file.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground">No files found</p>
                  )}
                </div>
              )}
            </div>

            <Button
              onClick={handleGenerate}
              disabled={generateMutation.isPending}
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
                ✓ This agent definition has been saved to Supabase as <code className="text-xs bg-background px-1 py-0.5 rounded">agent-config.json</code>
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                The agent will now use these instructions when performing searches.
              </p>
            </div>
          </Card>
        )}

        <Card className="p-6 mt-6">
          <h3 className="font-semibold mb-2">How It Works</h3>
          <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
            <li>Upload a Word document (.docx) to your Supabase Storage bucket</li>
            <li>Enter the bucket name and file path above</li>
            <li>Click "Generate Agent Definition" to analyze the document with GPT</li>
            <li>GPT will extract the purpose, methods, tasks, and rules from your document</li>
            <li>A comprehensive agent configuration is automatically created and saved</li>
            <li>The agent will use these instructions when analyzing targets</li>
          </ol>
        </Card>
      </main>
    </div>
  );
}
