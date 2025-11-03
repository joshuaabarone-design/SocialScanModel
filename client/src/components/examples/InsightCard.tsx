import { InsightCard } from '../InsightCard';
import { Brain } from 'lucide-react';

export default function InsightCardExample() {
  return (
    <div className="p-8">
      <InsightCard 
        icon={Brain}
        label="Confidence Score"
        value="92%"
      />
    </div>
  );
}
