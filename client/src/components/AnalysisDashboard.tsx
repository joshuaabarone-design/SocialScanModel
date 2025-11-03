import { Card } from "@/components/ui/card";
import { AnalysisResultsHeader } from "./AnalysisResultsHeader";
import { InsightCard } from "./InsightCard";
import { PersonalityTraitBar } from "./PersonalityTraitBar";
import { HobbyTag } from "./HobbyTag";
import { Brain, Image, TrendingUp, Calendar, Camera, Music, Palette, Plane, Coffee, BookOpen } from "lucide-react";
import avatarImg from "@assets/generated_images/Sample_profile_avatar_2_ae561cd8.png";

export function AnalysisDashboard() {
  const personalityTraits = [
    { trait: "Openness", score: 85 },
    { trait: "Conscientiousness", score: 72 },
    { trait: "Extraversion", score: 68 },
    { trait: "Agreeableness", score: 79 },
    { trait: "Emotional Stability", score: 65 }
  ];

  const hobbies = [
    { icon: Camera, label: "Photography" },
    { icon: Music, label: "Music" },
    { icon: Palette, label: "Art & Design" },
    { icon: Plane, label: "Travel" },
    { icon: Coffee, label: "Food & Dining" },
    { icon: BookOpen, label: "Reading" }
  ];

  return (
    <div className="min-h-screen bg-background">
      <AnalysisResultsHeader 
        name="Alex Rivera"
        handle="@alexrivera"
        avatarUrl={avatarImg}
        type="individual"
      />
      
      <div className="container max-w-7xl mx-auto p-8 space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <InsightCard icon={Brain} label="Personality Type" value="ENFP" />
          <InsightCard icon={TrendingUp} label="Confidence Score" value="92%" />
          <InsightCard icon={Image} label="Images Analyzed" value="247" />
          <InsightCard icon={Calendar} label="Last Updated" value="2 hrs" />
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Card className="p-6">
              <h3 className="text-xl font-semibold mb-6">Personality Traits</h3>
              <div className="space-y-4">
                {personalityTraits.map((item, index) => (
                  <PersonalityTraitBar key={index} {...item} />
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-xl font-semibold mb-4">Behavioral Insights</h3>
              <div className="space-y-4">
                <div className="p-4 bg-muted/50 rounded-lg">
                  <h4 className="font-medium mb-2">Visual Preferences</h4>
                  <p className="text-sm text-muted-foreground">
                    Strong affinity for vibrant colors and dynamic compositions. Prefers outdoor settings and natural lighting.
                  </p>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg">
                  <h4 className="font-medium mb-2">Social Patterns</h4>
                  <p className="text-sm text-muted-foreground">
                    Highly social with frequent group activities. Values community and shared experiences.
                  </p>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg">
                  <h4 className="font-medium mb-2">Lifestyle Indicators</h4>
                  <p className="text-sm text-muted-foreground">
                    Active lifestyle with emphasis on creativity and exploration. Work-life balance is important.
                  </p>
                </div>
              </div>
            </Card>
          </div>

          <div className="space-y-8">
            <Card className="p-6">
              <h3 className="text-xl font-semibold mb-4">Detected Hobbies</h3>
              <div className="flex flex-wrap gap-2">
                {hobbies.map((hobby, index) => (
                  <HobbyTag key={index} {...hobby} />
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-xl font-semibold mb-4">Analysis Summary</h3>
              <div className="space-y-4 text-sm">
                <div>
                  <span className="font-medium">Dominant Themes:</span>
                  <p className="text-muted-foreground mt-1">
                    Creativity, Adventure, Social Connection
                  </p>
                </div>
                <div>
                  <span className="font-medium">Color Palette:</span>
                  <div className="flex gap-2 mt-2">
                    <div className="w-8 h-8 rounded-md bg-blue-500" title="Blue" />
                    <div className="w-8 h-8 rounded-md bg-green-500" title="Green" />
                    <div className="w-8 h-8 rounded-md bg-yellow-500" title="Yellow" />
                    <div className="w-8 h-8 rounded-md bg-purple-500" title="Purple" />
                  </div>
                </div>
                <div>
                  <span className="font-medium">Content Style:</span>
                  <p className="text-muted-foreground mt-1">
                    Authentic, Vibrant, Experiential
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
