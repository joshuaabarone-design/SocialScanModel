import { LandingHero } from "./LandingHero";
import { FeaturesSection } from "./FeaturesSection";
import { HowItWorksSection } from "./HowItWorksSection";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./ThemeToggle";

export function LandingPage() {
  const handleGetStarted = () => {
    console.log("Navigate to dashboard");
  };

  return (
    <div className="min-h-screen">
      <header className="fixed top-0 left-0 right-0 z-50 border-b bg-background/80 backdrop-blur-sm">
        <div className="container max-w-7xl mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-lg">P</span>
              </div>
              <span className="font-bold text-xl">PsyProfile</span>
            </div>
            
            <nav className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-sm font-medium hover-elevate px-3 py-2 rounded-md transition-colors">
                Features
              </a>
              <a href="#how-it-works" className="text-sm font-medium hover-elevate px-3 py-2 rounded-md transition-colors">
                How It Works
              </a>
              <a href="#pricing" className="text-sm font-medium hover-elevate px-3 py-2 rounded-md transition-colors">
                Pricing
              </a>
            </nav>

            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Button 
                onClick={handleGetStarted}
                data-testid="button-header-get-started"
              >
                Get Started
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="pt-16">
        <LandingHero />
        <div id="features">
          <FeaturesSection />
        </div>
        <div id="how-it-works">
          <HowItWorksSection />
        </div>
        
        <section className="py-20 bg-primary text-primary-foreground">
          <div className="container px-4 mx-auto max-w-4xl text-center space-y-8">
            <h2 className="text-4xl md:text-5xl font-bold">
              Ready to Unlock Insights?
            </h2>
            <p className="text-xl opacity-90">
              Start analyzing social media profiles and discover psychological patterns today
            </p>
            <Button 
              size="lg" 
              variant="secondary"
              className="text-base px-8"
              onClick={handleGetStarted}
              data-testid="button-cta-get-started"
            >
              Get Started Free
            </Button>
          </div>
        </section>

        <footer className="py-12 border-t">
          <div className="container px-4 mx-auto max-w-7xl">
            <div className="grid md:grid-cols-4 gap-8">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                    <span className="text-primary-foreground font-bold text-lg">P</span>
                  </div>
                  <span className="font-bold text-xl">PsyProfile</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  AI-powered social media analysis for personality insights
                </p>
              </div>
              
              <div>
                <h4 className="font-semibold mb-4">Product</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li><a href="#" className="hover:text-foreground transition-colors">Features</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">Pricing</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">API</a></li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-semibold mb-4">Resources</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li><a href="#" className="hover:text-foreground transition-colors">Documentation</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">Blog</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">Support</a></li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-semibold mb-4">Company</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li><a href="#" className="hover:text-foreground transition-colors">About</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">Privacy</a></li>
                  <li><a href="#" className="hover:text-foreground transition-colors">Terms</a></li>
                </ul>
              </div>
            </div>
            
            <div className="mt-12 pt-8 border-t text-center text-sm text-muted-foreground">
              <p>&copy; 2025 PsyProfile. All rights reserved.</p>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
