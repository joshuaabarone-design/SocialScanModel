import { FeatureCard } from "./FeatureCard";
import { Brain, TrendingUp, Target, Users, Palette, BarChart3 } from "lucide-react";

export function FeaturesSection() {
  const features = [
    {
      icon: Brain,
      title: "Personality Analysis",
      description: "Deep insights into personality traits based on visual preferences, posting patterns, and content themes."
    },
    {
      icon: TrendingUp,
      title: "Behavioral Patterns",
      description: "Identify habits, routines, and behavioral tendencies from social media activity and image content."
    },
    {
      icon: Target,
      title: "Hobby Detection",
      description: "Discover interests, hobbies, and passions through image analysis and visual pattern recognition."
    },
    {
      icon: Users,
      title: "Corporate Profiling",
      description: "Analyze brand identities, company cultures, and organizational values through visual content."
    },
    {
      icon: Palette,
      title: "Aesthetic Analysis",
      description: "Understand visual preferences, color palettes, and design sensibilities from image collections."
    },
    {
      icon: BarChart3,
      title: "Comprehensive Reports",
      description: "Generate detailed analysis reports with visualizations, insights, and actionable recommendations."
    }
  ];

  return (
    <section className="py-20 bg-muted/30">
      <div className="container px-4 mx-auto max-w-7xl">
        <div className="text-center mb-16 space-y-4">
          <h2 className="text-4xl md:text-5xl font-bold">Powerful Analysis Features</h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Advanced AI-powered tools to extract meaningful insights from visual content
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <FeatureCard key={index} {...feature} />
          ))}
        </div>
      </div>
    </section>
  );
}
