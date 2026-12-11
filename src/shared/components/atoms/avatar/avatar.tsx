import './avatar.css';

interface AvatarProps {
  /** Shown as initials, and read aloud. */
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
  round?: boolean;
  className?: string;
}

function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((word) => word[0]).join('').toUpperCase();
}

export function Avatar({ name, src, size = 'md', round = false, className = '' }: AvatarProps) {
  return (
    <span
      className={['avatar', `avatar--${size}`, round && 'avatar--round', className].filter(Boolean).join(' ')}
      role="img"
      aria-label={name}
    >
      {src ? <img src={src} alt="" /> : initialsOf(name)}
    </span>
  );
}
