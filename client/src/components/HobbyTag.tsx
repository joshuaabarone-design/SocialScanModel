import { Badge } from "@/components/ui/badge";
import { LucideIcon } from "lucide-react";

interface HobbyTagProps {
  icon: LucideIcon;
  label: string;
}

export function HobbyTag({ icon: Icon, label }: HobbyTagProps) {
  return (
    <Badge variant="secondary" className="px-3 py-1.5 gap-2" data-testid={`tag-${label.toLowerCase().replace(/\s/g, '-')}`}>
      <Icon className="h-3.5 w-3.5" />
      <span>{label}</span>
    </Badge>
  );
}
