import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Download, Share2 } from "lucide-react";

interface AnalysisResultsHeaderProps {
  name: string;
  handle?: string;
  avatarUrl?: string;
  type: "individual" | "corporate";
}

export function AnalysisResultsHeader({ name, handle, avatarUrl, type }: AnalysisResultsHeaderProps) {
  const handleDownload = () => {
    console.log("Download report");
  };

  const handleShare = () => {
    console.log("Share results");
  };

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 bg-card border-b">
      <div className="flex items-center gap-4">
        <Avatar className="h-16 w-16">
          <AvatarImage src={avatarUrl} alt={name} />
          <AvatarFallback>{name.substring(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <h2 className="text-2xl font-bold" data-testid="text-profile-name">{name}</h2>
          {handle && (
            <p className="text-sm text-muted-foreground" data-testid="text-profile-handle">
              {handle}
            </p>
          )}
          <p className="text-xs text-muted-foreground capitalize">{type} Profile</p>
        </div>
      </div>
      <div className="flex gap-2">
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
          Download Report
        </Button>
      </div>
    </div>
  );
}
