import { Atom, BookOpen, Cpu, Landmark, Languages } from 'lucide-react';

interface SubjectIconProps {
  iconName: string;
  className?: string;
}

export function SubjectIcon({ iconName, className = 'h-6 w-6' }: SubjectIconProps) {
  switch (iconName) {
    case 'Atom':
      return <Atom className={className} aria-hidden="true" />;
    case 'Landmark':
      return <Landmark className={className} aria-hidden="true" />;
    case 'Languages':
      return <Languages className={className} aria-hidden="true" />;
    case 'Cpu':
      return <Cpu className={className} aria-hidden="true" />;
    default:
      return <BookOpen className={className} aria-hidden="true" />;
  }
}
