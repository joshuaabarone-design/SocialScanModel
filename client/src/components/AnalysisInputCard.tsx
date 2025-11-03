import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LinkIcon, Upload, Loader2 } from "lucide-react";

export function AnalysisInputCard() {
  const [imageUrl, setImageUrl] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleUrlAnalysis = () => {
    console.log("Analyzing URL:", imageUrl);
    setIsAnalyzing(true);
    setTimeout(() => {
      setIsAnalyzing(false);
      console.log("Analysis complete");
    }, 2000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      console.log("Files uploaded:", files.length);
      setIsAnalyzing(true);
      setTimeout(() => {
        setIsAnalyzing(false);
        console.log("Analysis complete");
      }, 2000);
    }
  };

  return (
    <Card className="p-8 max-w-2xl mx-auto">
      <div className="space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold">Start Analysis</h2>
          <p className="text-muted-foreground">
            Enter image URLs or upload files to begin psychological profiling
          </p>
        </div>

        <Tabs defaultValue="url" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="url" data-testid="tab-url">
              <LinkIcon className="h-4 w-4 mr-2" />
              Image URL
            </TabsTrigger>
            <TabsTrigger value="upload" data-testid="tab-upload">
              <Upload className="h-4 w-4 mr-2" />
              Upload Files
            </TabsTrigger>
          </TabsList>

          <TabsContent value="url" className="space-y-4 mt-6">
            <div className="space-y-2">
              <Label htmlFor="image-url">Image URL</Label>
              <Input
                id="image-url"
                type="url"
                placeholder="https://example.com/image.jpg"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                data-testid="input-image-url"
              />
              <p className="text-xs text-muted-foreground">
                Enter publicly accessible image URLs from social media or web
              </p>
            </div>
            <Button 
              className="w-full" 
              onClick={handleUrlAnalysis}
              disabled={!imageUrl || isAnalyzing}
              data-testid="button-analyze-url"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                "Analyze Image"
              )}
            </Button>
          </TabsContent>

          <TabsContent value="upload" className="space-y-4 mt-6">
            <div className="space-y-4">
              <div className="border-2 border-dashed rounded-lg p-12 text-center hover-elevate transition-all cursor-pointer">
                <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-sm font-medium mb-2">
                  Drop images here or click to browse
                </p>
                <p className="text-xs text-muted-foreground mb-4">
                  Support for JPG, PNG, WEBP up to 10MB
                </p>
                <Input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  id="file-upload"
                  onChange={handleFileUpload}
                  data-testid="input-file-upload"
                />
                <label htmlFor="file-upload">
                  <Button variant="secondary" asChild>
                    <span>Browse Files</span>
                  </Button>
                </label>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Card>
  );
}
