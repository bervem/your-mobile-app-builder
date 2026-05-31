import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useUiStore } from '@/store/ui';
import { FeedItem, FeedVideo } from '@/components/feed/FeedItem';
import { CommentSheet } from '@/components/comments/CommentSheet';
import { Loader2, Sparkles, Tv, TrendingUp, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MOCK_VIDEOS } from '@/lib/mockData';

const Home = () => {
  const tab = useUiStore((s) => s.feedTab);
  const setTab = useUiStore((s) => s.setFeedTab);
  const { user } = useAuth();
  const [openCommentsFor, setOpenCommentsFor] = useState<string | null>(null);

  const { data: videos = [], isLoading } = useQuery({
    queryKey: ['feed', tab, user?.id],
    queryFn: async (): Promise<FeedVideo[]> => {
      let data: any[] = [];
      try {
        let q = supabase
          .from('videos')
          .select('id, user_id, title, description, tags, file_url, thumbnail_url, views, profiles!videos_user_id_fkey (username, avatar_url)')
          .eq('is_public', true)
          .limit(30);

        if (tab === 'trending') q = q.order('views', { ascending: false });
        else q = q.order('created_at', { ascending: false });

        if (tab === 'following' && user) {
          const { data: f } = await supabase.from('follows').select('followed_id').eq('follower_id', user.id);
          const ids = (f ?? []).map((x) => x.followed_id);
          if (ids.length > 0) {
            q = q.in('user_id', ids);
            const { data: res } = await q;
            data = res ?? [];
          }
        } else {
          const { data: res } = await q;
          data = res ?? [];
        }
      } catch (e) {
        // fail silently and load mock fallback
      }

      // Fallback to high-quality vertical mock videos if database is unseeded or offline
      if (data.length === 0) {
        if (tab === 'trending') {
          return [...MOCK_VIDEOS].sort((a, b) => b.views - a.views) as any;
        } else if (tab === 'following') {
          return MOCK_VIDEOS.slice(0, 3) as any;
        } else {
          return MOCK_VIDEOS as any;
        }
      }

      return data as any;
    },
  });

  return (
    <div className="relative h-full w-full bg-black">
      {/* Tabs floating top */}
      <div className="absolute inset-x-0 top-0 z-30 flex items-center justify-center pt-[max(env(safe-area-inset-top),12px)]">
        <div className="flex items-center gap-5 text-sm font-semibold text-white/70">
          <TabBtn active={tab === 'following'} onClick={() => setTab('following')}>
            Seguiti
          </TabBtn>
          <span className="text-white/30">|</span>
          <TabBtn active={tab === 'foryou'} onClick={() => setTab('foryou')}>
            Per te
          </TabBtn>
          <span className="text-white/30">|</span>
          <TabBtn active={tab === 'trending'} onClick={() => setTab('trending')}>
            Trending
          </TabBtn>
        </div>
      </div>

      {/* Feed */}
      {isLoading ? (
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : videos.length === 0 ? (
        <EmptyFeed tab={tab} />
      ) : (
        <div className="snap-y-mandatory scrollbar-hide h-full overflow-y-scroll">
          {videos.map((v, idx) => (
            <FeedSlide key={v.id} video={v} index={idx} onOpenComments={setOpenCommentsFor} />
          ))}
        </div>
      )}

      <CommentSheet
        videoId={openCommentsFor}
        open={!!openCommentsFor}
        onOpenChange={(o) => !o && setOpenCommentsFor(null)}
      />
    </div>
  );
};

const TabBtn = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button
    onClick={onClick}
    className={cn('relative pb-1 transition-colors drop-shadow-md', active && 'text-white')}
  >
    {children}
    {active && (
      <motion.div
        layoutId="feed-tab-underline"
        className="absolute bottom-0 left-0 right-0 mx-auto h-0.5 w-6 rounded-full bg-white"
      />
    )}
  </button>
);

const FeedSlide = ({
  video,
  index,
  onOpenComments,
}: {
  video: FeedVideo;
  index: number;
  onOpenComments: (id: string) => void;
}) => {
  const { ref, inView } = useInView({ threshold: 0.6 });
  return (
    <div ref={ref} className="h-full w-full">
      <FeedItem video={video} active={inView} onOpenComments={onOpenComments} />
    </div>
  );
};

const EmptyFeed = ({ tab }: { tab: string }) => (
  <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center bg-black">
    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-brand shadow-glow-pink">
      {tab === 'trending' ? (
        <TrendingUp className="h-10 w-10 text-white" />
      ) : tab === 'following' ? (
        <Users className="h-10 w-10 text-white" />
      ) : (
        <Sparkles className="h-10 w-10 text-white" />
      )}
    </div>
    <h2 className="font-display text-2xl font-bold text-white">Niente ancora qui</h2>
    <p className="max-w-xs text-sm text-white/70">
      {tab === 'following'
        ? 'Segui qualcuno per vedere i suoi video qui.'
        : 'Sii il primo a caricare un video su Social TV!'}
    </p>
    <a
      href="/upload"
      className="mt-4 flex items-center gap-2 rounded-full bg-gradient-brand px-6 py-3 text-sm font-semibold text-white shadow-glow-pink"
    >
      <Tv className="h-4 w-4" />
      Carica un video
    </a>
  </div>
);

export default Home;