import { AnalysisResultsHeader } from '../AnalysisResultsHeader';
import avatarImg from '@assets/generated_images/Sample_profile_avatar_1_d99aa8ce.png';

export default function AnalysisResultsHeaderExample() {
  return (
    <AnalysisResultsHeader 
      name="Sarah Johnson"
      handle="@sarahjdesign"
      avatarUrl={avatarImg}
      type="individual"
    />
  );
}
