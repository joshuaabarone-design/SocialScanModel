import { FeatureCard } from '../FeatureCard';
import { Brain } from 'lucide-react';

export default function FeatureCardExample() {
  return (
    <div className="p-8">
      <FeatureCard 
        icon={Brain}
        title="Personality Analysis"
        description="Deep insights into personality traits based on visual preferences, posting patterns, and content themes."
      />
    </div>
  );
}
