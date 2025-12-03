import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Brain, History, Link2, ArrowLeft } from "lucide-react";

interface AppHeaderProps {
  title?: string;
  showBack?: boolean;
  backPath?: string;
  showNav?: boolean;
}

export function AppHeader({ 
  title, 
  showBack = false, 
  backPath = "/search",
  showNav = true 
}: AppHeaderProps) {
  const [, setLocation] = useLocation();

  return (
    <header className="border-b sticky top-0 bg-background/95 backdrop-blur-sm z-50">
      <div className="container max-w-7xl mx-auto px-4">
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {showBack ? (
              <>
                <Button 
                  variant="ghost" 
                  size="icon"
                  onClick={() => setLocation(backPath)}
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                {title && (
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                      <Brain className="h-5 w-5 text-primary-foreground" />
                    </div>
                    <span className="font-bold text-xl">{title}</span>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
                  <Brain className="h-5 w-5 text-primary-foreground" />
                </div>
                <span className="font-bold text-xl hidden sm:inline">
                  {title || "PsyProfile"}
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            {showNav && (
              <>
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
              </>
            )}
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}
