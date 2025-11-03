interface PersonalityTraitBarProps {
  trait: string;
  score: number;
  color?: string;
}

export function PersonalityTraitBar({ trait, score, color = "bg-primary" }: PersonalityTraitBarProps) {
  return (
    <div className="space-y-2" data-testid={`trait-${trait.toLowerCase().replace(/\s/g, '-')}`}>
      <div className="flex justify-between items-center">
        <span className="text-sm font-medium">{trait}</span>
        <span className="text-sm text-muted-foreground">{score}%</span>
      </div>
      <div className="h-3 bg-secondary rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all duration-500`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}
