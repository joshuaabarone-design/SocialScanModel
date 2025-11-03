import { Card } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface InsightCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  trend?: "up" | "down";
}

export function InsightCard({ icon: Icon, label, value, trend }: InsightCardProps) {
  return (
    <Card className="p-6">
      <div className="flex items-start justify-between">
        <div className="space-y-2 flex-1">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-3xl font-bold" data-testid={`value-${label.toLowerCase().replace(/\s/g, '-')}`}>
            {value}
          </p>
        </div>
        <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
          <Icon className="h-6 w-6 text-primary" />
        </div>
      </div>
    </Card>
  );
}
