import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { VideoPlayer } from '@/components/video/VideoPlayer';
import { VideoActions } from '@/components/video/VideoActions';
import { VideoMeta } from '@/components/video/VideoMeta';
import { useNavigate } from 'react-router-dom';

export interface FeedVideo {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  tags: string[] | null;
  file_url: string;
  thumbnail_url: string | null;
  views: number;
  profiles: { username: string; avatar_url: string | null } | null;
}

interface Props {
  video: FeedVideo;
  active: boolean;
  onOpenComments: (id: string) => void;
}

export const FeedItem = ({ video, active, onOpenComments }: Props) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showHeart, setShowHeart] = useState(false);

  const username = video.profiles?.username ?? 'utente';

  const { data: stats } = useQuery({
    queryKey: ['video-stats', video.id, user?.id],
    queryFn: async () => {
      const [likesRes, commentsRes, likedRes, savedRes] = await Promise.all([
        supabase.from('likes').select('id', { count: 'exact', head: true }).eq('video_id', video.id),
        supabase.from('comments').select('id', { count: 'exact', head: true }).eq('video_id', video.id),
        user
          ? supabase.from('likes').select('id').eq('video_id', video.id).eq('user_id', user.id).maybeSingle()
          : Promise.resolve({ data: null }),
        user
          ? supabase.from('saved_videos').select('id').eq('video_id', video.id).eq('user_id', user.id).maybeSingle()
          : Promise.resolve({ data: null }),
      ]);
      return {
        likes: likesRes.count ?? 0,
        comments: commentsRes.count ?? 0,
        liked: !!likedRes.data,
        saved: !!savedRes.data,
      };
    },
  });

  const toggleLike = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Accedi per mettere mi piace');
      if (stats?.liked) {
        await supabase.from('likes').delete().eq('video_id', video.id).eq('user_id', user.id);
      } else {
        await supabase.from('likes').insert({ video_id: video.id, user_id: user.id });
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['video-stats', video.id] }),
    onError: (e: Error) => toast({ title: 'Ops', description: e.message, variant: 'destructive' }),
  });

  const toggleSave = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Accedi per salvare');
      if (stats?.saved) {
        await supabase.from('saved_videos').delete().eq('video_id', video.id).eq('user_id', user.id);
      } else {
        await supabase.from('saved_videos').insert({ video_id: video.id, user_id: user.id });
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['video-stats', video.id] }),
    onError: (e: Error) => toast({ title: 'Ops', description: e.message, variant: 'destructive' }),
  });

  const recordView = async () => {
    if (!user) return;
    try {
      await supabase.from('video_views').insert({ video_id: video.id, user_id: user.id });
      await supabase.rpc('increment_video_views', { vid: video.id });
    } catch {
      // best-effort
    }
  };

  const onShare = async () => {
    const url = `${window.location.origin}/video/${video.id}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: video.title, url });
      } catch {}
    } else {
      await navigator.clipboard.writeText(url);
      toast({ title: 'Link copiato!' });
    }
  };

  const onDoubleTap = () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    setShowHeart(true);
    setTimeout(() => setShowHeart(false), 800);
    if (!stats?.liked) toggleLike.mutate();
  };

  const onReport = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    await supabase.from('reports').insert({
      reporter_id: user.id,
      video_id: video.id,
      reason: 'Contenuto inappropriato (segnalazione rapida)',
    });
    toast({ title: 'Segnalato', description: 'Grazie, esamineremo il contenuto.' });
  };

  return (
    <section className="snap-start-always relative h-full w-full">
      <VideoPlayer
        src={video.file_url}
        poster={video.thumbnail_url ?? undefined}
        active={active}
        onView={recordView}
        onDoubleTap={onDoubleTap}
      />

      {/* Top + bottom gradients for legibility */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-overlay-top" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-overlay-bottom" />

      {/* Heart double-tap animation */}
      <AnimatePresence>
        {showHeart && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1.2, opacity: 1 }}
            exit={{ scale: 1.5, opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          >
            <Heart className="h-32 w-32 fill-primary text-primary drop-shadow-2xl" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-left: meta */}
      <div className="absolute bottom-4 left-4 right-20 z-10">
        <VideoMeta
          username={username}
          title={video.title}
          description={video.description}
          tags={video.tags}
        />
      </div>

      {/* Right side: actions */}
      <div className="absolute bottom-4 right-2 z-10">
        <VideoActions
          authorUsername={username}
          authorAvatar={video.profiles?.avatar_url}
          liked={!!stats?.liked}
          saved={!!stats?.saved}
          likes={stats?.likes ?? 0}
          comments={stats?.comments ?? 0}
          onLike={() => (user ? toggleLike.mutate() : navigate('/auth'))}
          onComment={() => onOpenComments(video.id)}
          onShare={onShare}
          onSave={() => (user ? toggleSave.mutate() : navigate('/auth'))}
          onReport={onReport}
        />
      </div>
    </section>
  );
};