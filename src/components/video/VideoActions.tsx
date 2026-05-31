import { Heart, MessageCircle, Share2, Bookmark, MoreHorizontal } from 'lucide-react';
import { motion } from 'framer-motion';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useNavigate } from 'react-router-dom';
import { formatCount } from '@/lib/supabase-helpers';
import { cn } from '@/lib/utils';

interface Props {
  authorUsername: string;
  authorAvatar?: string | null;
  liked: boolean;
  saved: boolean;
  likes: number;
  comments: number;
  onLike: () => void;
  onComment: () => void;
  onShare: () => void;
  onSave: () => void;
  onReport: () => void;
}

export const VideoActions = ({
  authorUsername,
  authorAvatar,
  liked,
  saved,
  likes,
  comments,
  onLike,
  onComment,
  onShare,
  onSave,
  onReport,
}: Props) => {
  const navigate = useNavigate();

  return (
    <div className="pointer-events-auto flex flex-col items-center gap-5 text-white">
      <button
        onClick={() => navigate(`/profile/${authorUsername}`)}
        className="relative flex flex-col items-center"
        aria-label={`Profilo di ${authorUsername}`}
      >
        <Avatar className="h-12 w-12 border-2 border-white shadow-elevated">
          <AvatarImage src={authorAvatar ?? undefined} />
          <AvatarFallback className="bg-muted text-foreground">
            {authorUsername.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
      </button>

      <ActionButton onClick={onLike} active={liked} label={formatCount(likes)} ariaLabel="Mi piace">
        <motion.div whileTap={{ scale: 1.4 }} transition={{ type: 'spring', stiffness: 400 }}>
          <Heart
            className={cn('h-8 w-8 transition-colors', liked ? 'fill-primary text-primary' : 'text-white')}
            strokeWidth={2}
          />
        </motion.div>
      </ActionButton>

      <ActionButton onClick={onComment} label={formatCount(comments)} ariaLabel="Commenti">
        <MessageCircle className="h-8 w-8 text-white" strokeWidth={2} />
      </ActionButton>

      <ActionButton onClick={onSave} active={saved} label="Salva" ariaLabel="Salva">
        <Bookmark
          className={cn('h-8 w-8', saved ? 'fill-neon-yellow text-neon-yellow' : 'text-white')}
          strokeWidth={2}
        />
      </ActionButton>

      <ActionButton onClick={onShare} label="Condividi" ariaLabel="Condividi">
        <Share2 className="h-8 w-8 text-white" strokeWidth={2} />
      </ActionButton>

      <ActionButton onClick={onReport} label="Altro" ariaLabel="Altre azioni">
        <MoreHorizontal className="h-7 w-7 text-white" strokeWidth={2} />
      </ActionButton>
    </div>
  );
};

const ActionButton = ({
  onClick,
  active,
  label,
  children,
  ariaLabel,
}: {
  onClick: () => void;
  active?: boolean;
  label: string;
  children: React.ReactNode;
  ariaLabel: string;
}) => (
  <button onClick={onClick} className="flex flex-col items-center gap-1" aria-label={ariaLabel}>
    <div className={cn('flex h-11 w-11 items-center justify-center', active && 'animate-fade-up')}>{children}</div>
    <span className="text-[11px] font-semibold drop-shadow-md">{label}</span>
  </button>
);