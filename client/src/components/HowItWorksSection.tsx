import { Card } from "@/components/ui/card";
import { Upload, Scan, Brain, FileText } from "lucide-react";

export function HowItWorksSection() {
  const steps = [
    {
      number: 1,
      icon: Upload,
      title: "Upload Images",
      description: "Provide image URLs or upload photos from social media profiles"
    },
    {
      number: 2,
      icon: Scan,
      title: "AI Analysis",
      description: "Our AI scans visual elements, themes, and patterns"
    },
    {
      number: 3,
      icon: Brain,
      title: "Extract Insights",
      description: "Generate personality traits, behaviors, and interests"
    },
    {
      number: 4,
      icon: FileText,
      title: "View Report",
      description: "Access comprehensive analysis with actionable insights"
    }
  ];

  return (
    <section className="py-20">
      <div className="container px-4 mx-auto max-w-7xl">
        <div className="text-center mb-16 space-y-4">
          <h2 className="text-4xl md:text-5xl font-bold">How It Works</h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Four simple steps to unlock psychological insights
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step, index) => (
            <div key={index} className="relative">
              <Card className="p-6 space-y-4 h-full">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                    <step.icon className="h-6 w-6 text-primary" />
                  </div>
                  <div className="text-4xl font-bold text-primary/20">
                    {step.number}
                  </div>
                </div>
                <h3 className="text-lg font-semibold">{step.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {step.description}
                </p>
              </Card>
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-1/2 -right-3 w-6 h-0.5 bg-primary/20" />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
