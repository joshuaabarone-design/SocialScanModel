import { HobbyTag } from '../HobbyTag';
import { Camera } from 'lucide-react';

export default function HobbyTagExample() {
  return (
    <div className="p-8">
      <HobbyTag icon={Camera} label="Photography" />
    </div>
  );
}
