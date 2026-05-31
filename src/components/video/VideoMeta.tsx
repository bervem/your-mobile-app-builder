import { Music2 } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Props {
  username: string;
  title: string;
  description?: string | null;
  tags?: string[] | null;
}

export const VideoMeta = ({ username, title, description, tags }: Props) => (
  <div className="text-white drop-shadow-md">
    <Link to={`/profile/${username}`} className="text-base font-bold">
      @{username}
    </Link>
    <p className="mt-1.5 line-clamp-2 text-sm leading-snug">{title}</p>
    {description && <p className="mt-1 line-clamp-2 text-xs text-white/80">{description}</p>}
    {tags && tags.length > 0 && (
      <p className="mt-1.5 flex flex-wrap gap-1.5 text-xs font-medium text-secondary">
        {tags.map((t) => (
          <span key={t}>#{t}</span>
        ))}
      </p>
    )}
    <div className="mt-2 flex items-center gap-1.5 text-xs text-white/70">
      <Music2 className="h-3 w-3" />
      <span>Audio originale · @{username}</span>
    </div>
  </div>
);