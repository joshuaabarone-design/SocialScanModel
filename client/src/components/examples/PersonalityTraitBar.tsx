import { PersonalityTraitBar } from '../PersonalityTraitBar';

export default function PersonalityTraitBarExample() {
  return (
    <div className="p-8 space-y-4 max-w-md">
      <PersonalityTraitBar trait="Openness" score={85} />
      <PersonalityTraitBar trait="Conscientiousness" score={72} />
      <PersonalityTraitBar trait="Extraversion" score={68} />
    </div>
  );
}
