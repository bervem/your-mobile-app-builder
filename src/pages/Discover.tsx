import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Search, Play, TrendingUp, Users, Flame, Hash, ArrowRight, Sparkles } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { formatCount } from '@/lib/supabase-helpers';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import {
  MOCK_VIDEOS,
  MOCK_CREATORS,
  MOCK_CATEGORIES,
  MOCK_HASHTAGS,
  searchMockProfiles,
  searchMockVideos
} from '@/lib/mockData';

type SearchTab = 'tutti' | 'video' | 'persone' | 'hashtag';

const Discover = () => {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tutti');
  const [activeTab, setActiveTab] = useState<SearchTab>('tutti');

  // 1. Fetch Videos from DB
  const { data: dbVideos = [] } = useQuery({
    queryKey: ['discover-videos', q, selectedCategory],
    queryFn: async () => {
      let query = supabase
        .from('videos')
        .select('id, title, thumbnail_url, views, tags, category, profiles!videos_user_id_fkey (username, avatar_url)')
        .eq('is_public', true)
        .order('views', { ascending: false });

      if (q.trim()) {
        query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`);
      }

      const { data } = await query;
      return data ?? [];
    },
  });

  // 2. Fetch Users from DB
  const { data: dbUsers = [] } = useQuery({
    queryKey: ['discover-users', q],
    enabled: q.trim().length > 0,
    queryFn: async () => {
      const { data } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url, bio')
        .or(`username.ilike.%${q}%,display_name.ilike.%${q}%`)
        .limit(20);
      return data ?? [];
    },
  });

  // Integrate Mock Data (database takes priority, mock falls back to avoid blank states)
  const mockFilteredVideos = searchMockVideos(q).filter(v => {
    if (selectedCategory !== 'Tutti' && v.category !== selectedCategory) return false;
    return true;
  });

  const combinedVideos = [...dbVideos];
  mockFilteredVideos.forEach(mv => {
    if (!combinedVideos.some(dv => dv.id === mv.id)) {
      combinedVideos.push(mv as any);
    }
  });

  const mockFilteredUsers = searchMockProfiles(q);
  const combinedUsers = [...dbUsers];
  mockFilteredUsers.forEach(mu => {
    if (!combinedUsers.some(du => du.username.toLowerCase() === mu.username.toLowerCase())) {
      combinedUsers.push(mu as any);
    }
  });

  // Extract all matching unique hashtags from the combined videos
  const activeHashtags = Array.from(
    new Set(
      combinedVideos.flatMap(v => v.tags ?? [])
    )
  ).filter(tag => q.trim() === '' || tag.toLowerCase().includes(q.toLowerCase()));

  // Reset tab if query is cleared
  const handleSearchChange = (val: string) => {
    setQ(val);
    if (!val) {
      setActiveTab('tutti');
    }
  };

  const isSearching = q.trim().length > 0;

  return (
    <div className="flex h-full flex-col bg-background text-foreground">
      {/* Dynamic Header */}
      <header
        className="sticky top-0 z-20 border-b border-border bg-background/95 px-4 pb-3 backdrop-blur"
        style={{ paddingTop: 'max(env(safe-area-inset-top), 12px)' }}
      >
        <div className="flex items-center justify-between mb-3">
          <h1 className="font-display text-2xl font-bold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary animate-pulse" /> Scopri
          </h1>
          {isSearching && (
            <button
              onClick={() => handleSearchChange('')}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Annulla
            </button>
          )}
        </div>

        {/* Beautiful Rounded Search Input */}
        <div className="relative mb-3">
          <Search className="absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Cerca video, creator, hashtag..."
            className="h-11 rounded-full border-0 bg-muted/70 pl-11 pr-4 focus-visible:ring-1 focus-visible:ring-primary/40 text-sm"
          />
        </div>

        {/* Horizontal Category Pill Slider */}
        <div className="scrollbar-hide flex gap-2 overflow-x-auto py-1">
          {MOCK_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                if (cat !== 'Tutti' && !isSearching) {
                  // If category selected and no active query, seed category filter
                }
              }}
              className={cn(
                'whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-300',
                selectedCategory === cat
                  ? 'bg-gradient-brand text-white shadow-glow-pink scale-105'
                  : 'bg-muted/65 text-muted-foreground hover:bg-muted'
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </header>

      {/* Main Discover Container */}
      <div className="flex-1 overflow-y-auto pb-6">
        
        {/* Search Results Screen */}
        {isSearching ? (
          <div className="flex flex-col h-full">
            {/* Search Domain Tabs */}
            <div className="sticky top-0 z-10 flex border-b border-border bg-background">
              {(['tutti', 'video', 'persone', 'hashtag'] as SearchTab[]).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    'flex-1 py-3 text-xs font-semibold capitalize transition-all border-b-2',
                    activeTab === tab
                      ? 'border-primary text-primary font-bold'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  )}
                >
                  {tab === 'persone' ? 'Creator' : tab === 'tutti' ? 'Tutti' : tab}
                </button>
              ))}
            </div>

            <div className="flex-1 p-4">
              {/* Tab: TUTTI (Hybrid Overview) */}
              {activeTab === 'tutti' && (
                <div className="flex flex-col gap-6">
                  {/* Matching Creators Preview */}
                  {combinedUsers.length > 0 && (
                    <div>
                      <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">Creator trovati</h3>
                      <div className="scrollbar-hide flex gap-3 overflow-x-auto pb-1">
                        {combinedUsers.slice(0, 5).map((u: any) => (
                          <button
                            key={u.id}
                            onClick={() => navigate(`/profile/${u.username}`)}
                            className="flex flex-col items-center flex-shrink-0 bg-muted/30 hover:bg-muted/50 transition-all p-3 rounded-2xl w-28 border border-border/40"
                          >
                            <Avatar className="h-12 w-12 border-2 border-primary/20">
                              <AvatarImage src={u.avatar_url ?? undefined} />
                              <AvatarFallback>{u.username.slice(0, 2).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <span className="mt-2 text-xs font-bold line-clamp-1 w-full text-center">@{u.username}</span>
                            <span className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1 w-full text-center">{u.display_name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Matching Videos Grid */}
                  <div>
                    <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">Video trovati</h3>
                    {combinedVideos.length > 0 ? (
                      <div className="grid grid-cols-2 gap-2">
                        {combinedVideos.map((v: any) => (
                          <VideoCard key={v.id} video={v} onClick={() => navigate(`/video/${v.id}`)} />
                        ))}
                      </div>
                    ) : (
                      <EmptyResults />
                    )}
                  </div>
                </div>
              )}

              {/* Tab: VIDEO */}
              {activeTab === 'video' && (
                combinedVideos.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2">
                    {combinedVideos.map((v: any) => (
                      <VideoCard key={v.id} video={v} onClick={() => navigate(`/video/${v.id}`)} />
                    ))}
                  </div>
                ) : (
                  <EmptyResults />
                )
              )}

              {/* Tab: PERSONE / CREATORS */}
              {activeTab === 'persone' && (
                combinedUsers.length > 0 ? (
                  <div className="flex flex-col gap-3">
                    {combinedUsers.map((u: any) => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between p-3 rounded-2xl bg-muted/30 border border-border/40 hover:bg-muted/50 transition-all"
                      >
                        <button
                          onClick={() => navigate(`/profile/${u.username}`)}
                          className="flex items-center gap-3 text-left flex-1"
                        >
                          <Avatar className="h-12 w-12 border border-primary/20">
                            <AvatarImage src={u.avatar_url ?? undefined} />
                            <AvatarFallback>{u.username.slice(0, 2).toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-bold text-foreground flex items-center gap-1">
                              @{u.username}
                            </p>
                            <p className="text-xs text-muted-foreground line-clamp-1">{u.display_name ?? u.username}</p>
                            {u.bio && <p className="text-[11px] text-muted-foreground/80 mt-0.5 line-clamp-1">{u.bio}</p>}
                          </div>
                        </button>
                        <button
                          onClick={() => navigate(`/profile/${u.username}`)}
                          className="text-xs font-semibold px-4 py-1.5 rounded-full bg-gradient-brand text-white shadow-glow-pink hover:scale-105 transition-all"
                        >
                          Vedi
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyResults />
                )
              )}

              {/* Tab: HASHTAG */}
              {activeTab === 'hashtag' && (
                activeHashtags.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {activeHashtags.map((tag) => (
                      <button
                        key={tag}
                        onClick={() => handleSearchChange(tag)}
                        className="flex items-center gap-4 p-3 rounded-2xl bg-muted/30 border border-border/40 hover:bg-muted/50 text-left transition-all w-full"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <Hash className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold">#{tag}</p>
                          <p className="text-xs text-muted-foreground">Mostra video corrispondenti</p>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <EmptyResults />
                )
              )}
            </div>
          </div>
        ) : (
          /* Search Idle Screen (Explore Landing) */
          <div className="flex flex-col gap-6 pt-4">
            
            {/* Recommended Creators Slider */}
            <div>
              <div className="flex items-center justify-between px-4 mb-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-primary" /> Creator in Evidenza
                </h2>
              </div>
              <div className="scrollbar-hide flex gap-3.5 overflow-x-auto px-4 pb-2">
                {MOCK_CREATORS.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => navigate(`/profile/${u.username}`)}
                    className="flex flex-col items-center flex-shrink-0 bg-gradient-to-b from-muted/30 to-muted/10 border border-border/30 hover:border-primary/20 p-3.5 rounded-2xl w-32 shadow-sm transition-all"
                  >
                    <Avatar className="h-16 w-16 border-2 border-primary shadow-glow-pink">
                      <AvatarImage src={u.avatar_url} />
                      <AvatarFallback>{u.username.slice(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <span className="mt-2.5 text-xs font-bold line-clamp-1 w-full text-center">@{u.username}</span>
                    <span className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1 w-full text-center">{u.display_name}</span>
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold mt-2">
                      {formatCount(u.followers)} fans
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Trending Tags & Videos Lists */}
            <div className="flex flex-col gap-6">
              <div className="px-4 border-t border-border/30 pt-4">
                <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 mb-1">
                  <Flame className="h-4 w-4 text-primary animate-bounce" /> Argomenti caldi
                </h2>
                <p className="text-xs text-muted-foreground">Scopri cosa si dice nella community</p>
              </div>

              {MOCK_HASHTAGS.map(({ tag, count }) => {
                // Filter mock videos corresponding to this tag
                const matchingVideos = MOCK_VIDEOS.filter(v => v.tags.includes(tag));
                if (matchingVideos.length === 0) return null;

                return (
                  <div key={tag} className="border-b border-border/10 pb-4">
                    {/* Hashtag Header */}
                    <div className="flex items-center justify-between px-4 mb-2.5">
                      <button
                        onClick={() => handleSearchChange(tag)}
                        className="flex items-center gap-2 hover:opacity-80 transition-all text-left"
                      >
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Hash className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold">#{tag}</p>
                          <p className="text-[10px] text-muted-foreground">{count}</p>
                        </div>
                      </button>
                      <button
                        onClick={() => handleSearchChange(tag)}
                        className="text-[10px] font-semibold text-muted-foreground hover:text-foreground flex items-center gap-0.5"
                      >
                        Vedi tutti <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>

                    {/* Horizontal Scroll of Videos for Hashtag */}
                    <div className="scrollbar-hide flex gap-2 overflow-x-auto px-4">
                      {matchingVideos.map((v) => (
                        <button
                          key={v.id}
                          onClick={() => navigate(`/video/${v.id}`)}
                          className="relative w-28 aspect-[9/16] rounded-xl overflow-hidden bg-muted flex-shrink-0 border border-border/20 shadow-sm"
                        >
                          <img
                            src={v.thumbnail_url}
                            alt={v.title}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent flex flex-col justify-end p-1.5 text-left pointer-events-none">
                            <p className="text-[8px] text-white/80 line-clamp-2 leading-tight font-medium">
                              {v.title}
                            </p>
                            <p className="text-[8px] text-white font-bold flex items-center gap-0.5 mt-1">
                              <Play className="h-2 w-2 fill-white text-white" />
                              {formatCount(v.views)}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

          </div>
        )}
      </div>
    </div>
  );
};

// Reusable Video Grid Card Component
const VideoCard = ({ video, onClick }: { video: any; onClick: () => void }) => {
  return (
    <button
      onClick={onClick}
      className="group relative aspect-[9/16] overflow-hidden rounded-2xl bg-muted border border-border/20 shadow-sm hover:scale-[1.02] active:scale-95 transition-all duration-300"
    >
      {video.thumbnail_url ? (
        <img
          src={video.thumbnail_url}
          alt={video.title}
          className="h-full w-full object-cover group-hover:scale-110 transition-all duration-700"
          loading="lazy"
        />
      ) : (
        <div className="flex h-full items-center justify-center bg-gradient-to-b from-muted to-muted/30">
          <Play className="h-8 w-8 text-primary/40 group-hover:scale-120 transition-all duration-300" />
        </div>
      )}
      {/* Overlay info */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-3 flex flex-col justify-end text-left">
        <p className="line-clamp-2 text-xs font-semibold text-white drop-shadow-sm leading-snug">
          {video.title}
        </p>
        <div className="mt-2 flex items-center justify-between text-[10px] text-white/90">
          <span className="font-semibold flex items-center gap-0.5">
            <Play className="h-2.5 w-2.5 fill-white text-white" />
            {formatCount(video.views)}
          </span>
          <span className="text-white/60 truncate max-w-[60px]">
            @{video.profiles?.username ?? 'utente'}
          </span>
        </div>
      </div>
    </button>
  );
};

// Reusable Empty State Component
const EmptyResults = () => (
  <div className="flex flex-col items-center justify-center py-16 text-center px-4">
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted/65 text-muted-foreground mb-4">
      <Search className="h-6 w-6" />
    </div>
    <h3 className="font-display text-base font-bold text-foreground mb-1">Nessun risultato trovato</h3>
    <p className="text-xs text-muted-foreground max-w-xs">
      Prova a cercare altri termini, creator o argomenti più generici.
    </p>
  </div>
);

export default Discover;