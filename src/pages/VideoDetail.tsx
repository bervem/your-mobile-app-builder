import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { FeedItem, FeedVideo } from '@/components/feed/FeedItem';
import { CommentSheet } from '@/components/comments/CommentSheet';
import { getMockVideo } from '@/lib/mockData';

const VideoDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [openComments, setOpenComments] = useState<string | null>(null);

  const { data: video, isLoading } = useQuery({
    queryKey: ['video', id],
    enabled: !!id,
    queryFn: async () => {
      let dbData = null;
      try {
        const { data, error } = await supabase
          .from('videos')
          .select('id, user_id, title, description, tags, file_url, thumbnail_url, views, profiles!videos_user_id_fkey (username, avatar_url)')
          .eq('id', id!)
          .maybeSingle();
        if (!error) {
          dbData = data;
        }
      } catch (e) {
        // fail silently and load mock fallback
      }

      // If video is not found in database, fall back to mock data
      if (!dbData) {
        const mockVid = getMockVideo(id!);
        if (mockVid) {
          return {
            id: mockVid.id,
            user_id: mockVid.user_id,
            title: mockVid.title,
            description: mockVid.description,
            tags: mockVid.tags,
            file_url: mockVid.file_url,
            thumbnail_url: mockVid.thumbnail_url,
            views: mockVid.views,
            profiles: {
              username: mockVid.profiles.username,
              avatar_url: mockVid.profiles.avatar_url,
            }
          } as FeedVideo;
        }
      }

      return dbData as unknown as FeedVideo | null;
    },
  });

  return (
    <div className="relative h-full w-full bg-black">
      <button
        onClick={() => navigate(-1)}
        className="absolute left-3 top-3 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur"
        style={{ marginTop: 'env(safe-area-inset-top)' }}
        aria-label="Indietro"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>

      {isLoading ? (
        <div className="flex h-full items-center justify-center text-white/60 bg-black">Caricamento...</div>
      ) : !video ? (
        <div className="flex h-full items-center justify-center text-white/60 bg-black">Video non trovato</div>
      ) : (
        <FeedItem video={video} active onOpenComments={setOpenComments} />
      )}

      <CommentSheet videoId={openComments} open={!!openComments} onOpenChange={(o) => !o && setOpenComments(null)} />
    </div>
  );
};

export default VideoDetail;