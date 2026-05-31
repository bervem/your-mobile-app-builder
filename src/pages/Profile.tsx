import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Settings, Edit2, Play, Heart, Bookmark, UserPlus, UserCheck, Share2, ArrowLeft } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { formatCount } from '@/lib/supabase-helpers';
import { cn } from '@/lib/utils';
import { getMockProfile, MOCK_VIDEOS } from '@/lib/mockData';

const Profile = () => {
  const { username: routeUsername } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [tab, setTab] = useState<'videos' | 'liked' | 'saved'>('videos');
  const [editing, setEditing] = useState(false);

  // Load profile (Supabase first, falling back to mock creators to guarantee clickable routes)
  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile-page', routeUsername ?? user?.id],
    enabled: !!(routeUsername || user?.id),
    queryFn: async () => {
      const q = supabase.from('profiles').select('*');
      
      let data = null;
      try {
        const res = routeUsername
          ? await q.eq('username', routeUsername).maybeSingle()
          : await q.eq('id', user!.id).maybeSingle();
        data = res.data;
      } catch (e) {
        // fail silently and try mock fallback
      }

      if (!data && routeUsername) {
        const mockProf = getMockProfile(routeUsername);
        if (mockProf) {
          return {
            id: mockProf.id,
            username: mockProf.username,
            display_name: mockProf.display_name,
            bio: mockProf.bio,
            avatar_url: mockProf.avatar_url,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            is_mock: true
          };
        }
      }

      return data;
    },
  });

  const isOwn = !routeUsername || (profile && user?.id === profile.id);

  // Load follows/likes counts
  const { data: counts } = useQuery({
    queryKey: ['profile-counts', profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      // Return custom mock stats if it's a mock user
      if ((profile as any)?.is_mock) {
        const mockProf = getMockProfile(profile!.username);
        if (mockProf) {
          return {
            followers: mockProf.followers,
            following: mockProf.following,
            likesGiven: 15,
            totalLikes: mockProf.likes,
          };
        }
      }

      const [followers, following, likesGiven, totalLikes] = await Promise.all([
        supabase.from('follows').select('id', { count: 'exact', head: true }).eq('followed_id', profile!.id),
        supabase.from('follows').select('id', { count: 'exact', head: true }).eq('follower_id', profile!.id),
        supabase.from('likes').select('id', { count: 'exact', head: true }).eq('user_id', profile!.id),
        supabase.rpc('count_user_video_likes' as any, { uid: profile!.id }).then((r) => r.data ?? 0),
      ]);
      return {
        followers: followers.count ?? 0,
        following: following.count ?? 0,
        likesGiven: likesGiven.count ?? 0,
        totalLikes: totalLikes as number,
      };
    },
  });

  // Check following relationship (skip for mock creators)
  const { data: isFollowing } = useQuery({
    queryKey: ['is-following', profile?.id, user?.id],
    enabled: !!profile?.id && !!user?.id && !isOwn && !(profile as any).is_mock,
    queryFn: async () => {
      const { data } = await supabase
        .from('follows')
        .select('id')
        .eq('follower_id', user!.id)
        .eq('followed_id', profile!.id)
        .maybeSingle();
      return !!data;
    },
  });

  const toggleFollow = useMutation({
    mutationFn: async () => {
      if (!user || !profile) return;
      
      // Handle mock follow
      if ((profile as any).is_mock) {
        toast({
          title: 'Seguito!',
          description: `Ora segui @${profile.username} su Social TV.`
        });
        return;
      }

      if (isFollowing) {
        await supabase.from('follows').delete().eq('follower_id', user.id).eq('followed_id', profile.id);
      } else {
        await supabase.from('follows').insert({ follower_id: user.id, followed_id: profile.id });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['is-following'] });
      qc.invalidateQueries({ queryKey: ['profile-counts'] });
    },
  });

  // Load creator videos
  const { data: videos = [] } = useQuery({
    queryKey: ['profile-videos', profile?.id, tab],
    enabled: !!profile?.id,
    queryFn: async () => {
      if ((profile as any)?.is_mock) {
        if (tab === 'videos') {
          return MOCK_VIDEOS.filter(v => v.profiles.username.toLowerCase() === profile!.username.toLowerCase());
        }
        return [];
      }

      if (tab === 'videos') {
        const { data } = await supabase
          .from('videos')
          .select('id, thumbnail_url, file_url, views, title')
          .eq('user_id', profile!.id)
          .order('created_at', { ascending: false });
        return data ?? [];
      } else if (tab === 'liked') {
        if (!isOwn) return [];
        const { data } = await supabase
          .from('likes')
          .select('videos:video_id (id, thumbnail_url, file_url, views, title)')
          .eq('user_id', profile!.id)
          .order('created_at', { ascending: false });
        return (data ?? []).map((r: any) => r.videos).filter(Boolean);
      } else {
        if (!isOwn) return [];
        const { data } = await supabase
          .from('saved_videos')
          .select('videos:video_id (id, thumbnail_url, file_url, views, title)')
          .eq('user_id', profile!.id)
          .order('created_at', { ascending: false });
        return (data ?? []).map((r: any) => r.videos).filter(Boolean);
      }
    },
  });

  if (!user && !routeUsername) {
    navigate('/auth');
    return null;
  }
  if (isLoading) return <div className="flex h-full items-center justify-center text-muted-foreground bg-background">Caricamento...</div>;
  if (!profile) return <div className="p-6 text-center text-muted-foreground bg-background h-full flex flex-col items-center justify-center">Profilo non trovato</div>;

  const onShare = async () => {
    const url = `${window.location.origin}/profile/${profile.username}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: `@${profile.username} su Social TV`, url });
      } catch {}
    } else {
      await navigator.clipboard.writeText(url);
      toast({ title: 'Link copiato!' });
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-background text-foreground">
      <header className="sticky top-0 z-10 flex items-center justify-between bg-background/95 px-3 py-3 backdrop-blur" style={{ paddingTop: 'max(env(safe-area-inset-top), 12px)' }}>
        {routeUsername ? (
          <button onClick={() => navigate(-1)} className="p-1" aria-label="Indietro"><ArrowLeft className="h-5 w-5" /></button>
        ) : <div className="w-7" />}
        <h1 className="font-display text-base font-semibold">@{profile.username}</h1>
        {isOwn ? (
          <button onClick={() => navigate('/settings')} className="p-1" aria-label="Impostazioni"><Settings className="h-5 w-5" /></button>
        ) : (
          <button onClick={onShare} className="p-1" aria-label="Condividi"><Share2 className="h-5 w-5" /></button>
        )}
      </header>

      <div className="flex flex-col items-center px-4 pb-4 pt-2">
        <Avatar className="h-24 w-24 border-2 border-primary shadow-glow-pink">
          <AvatarImage src={profile.avatar_url ?? undefined} />
          <AvatarFallback className="bg-muted text-2xl">
            {profile.username.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <h2 className="mt-3 font-display text-xl font-bold">{profile.display_name ?? profile.username}</h2>
        {profile.bio && <p className="mt-1.5 max-w-xs text-center text-sm text-muted-foreground">{profile.bio}</p>}

        <div className="mt-4 flex w-full max-w-xs items-center justify-around">
          <Stat label="Seguiti" value={counts?.following ?? 0} />
          <Divider />
          <Stat label="Follower" value={counts?.followers ?? 0} />
          <Divider />
          <Stat label="Like" value={counts?.totalLikes ?? 0} />
        </div>

        <div className="mt-4 flex w-full max-w-xs gap-2">
          {isOwn ? (
            <>
              <Button onClick={() => setEditing(true)} variant="secondary" className="flex-1 rounded-xl">
                <Edit2 className="mr-2 h-4 w-4" />Modifica profilo
              </Button>
              <Button onClick={onShare} variant="outline" size="icon" className="rounded-xl">
                <Share2 className="h-4 w-4" />
              </Button>
            </>
          ) : user ? (
            <Button
              onClick={() => toggleFollow.mutate()}
              className={cn('flex-1 rounded-xl', isFollowing ? '' : 'bg-gradient-brand text-white shadow-glow-pink')}
              variant={isFollowing ? 'secondary' : 'default'}
              disabled={toggleFollow.isPending}
            >
              {isFollowing ? <><UserCheck className="mr-2 h-4 w-4" />Seguito</> : <><UserPlus className="mr-2 h-4 w-4" />Segui</>}
            </Button>
          ) : (
            <Button onClick={() => navigate('/auth')} className="flex-1 rounded-xl bg-gradient-brand text-white shadow-glow-pink">Accedi per seguire</Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="sticky top-[60px] z-[5] flex border-b border-border bg-background">
        <TabBtn active={tab === 'videos'} onClick={() => setTab('videos')}><Play className="h-5 w-5" /></TabBtn>
        {isOwn && (
          <>
            <TabBtn active={tab === 'liked'} onClick={() => setTab('liked')}><Heart className="h-5 w-5" /></TabBtn>
            <TabBtn active={tab === 'saved'} onClick={() => setTab('saved')}><Bookmark className="h-5 w-5" /></TabBtn>
          </>
        )}
      </div>

      {/* Videos Grid */}
      <div className="grid grid-cols-3 gap-0.5 p-0.5 pb-16">
        {videos.map((v: any) => (
          <button
            key={v.id}
            onClick={() => navigate(`/video/${v.id}`)}
            className="relative aspect-[9/16] overflow-hidden bg-muted group active:scale-95 transition-all"
          >
            {v.thumbnail_url ? (
              <img src={v.thumbnail_url} alt={v.title} className="h-full w-full object-cover group-hover:scale-105 transition-all duration-500" loading="lazy" />
            ) : (
              <div className="flex h-full items-center justify-center bg-muted">
                <Play className="h-6 w-6 text-muted-foreground" />
              </div>
            )}
            <span className="absolute bottom-1.5 left-1.5 flex items-center gap-0.5 text-[9px] font-bold text-white drop-shadow-md bg-black/35 px-1.5 py-0.5 rounded-full">
              <Play className="h-2 w-2 fill-white text-white" />
              {formatCount(v.views)}
            </span>
          </button>
        ))}
        {videos.length === 0 && (
          <div className="col-span-3 px-6 py-16 text-center text-sm text-muted-foreground">Nessun video caricato</div>
        )}
      </div>

      {isOwn && profile && <EditProfileDialog open={editing} onOpenChange={setEditing} profile={profile} />}
    </div>
  );
};

const Stat = ({ label, value }: { label: string; value: number }) => (
  <div className="flex flex-col items-center">
    <span className="font-display text-lg font-bold">{formatCount(value)}</span>
    <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">{label}</span>
  </div>
);

const Divider = () => <div className="h-8 w-px bg-border/80" />;

const TabBtn = ({ active, onClick, children }: any) => (
  <button
    onClick={onClick}
    className={cn(
      'flex flex-1 items-center justify-center py-3.5 transition-all duration-300 border-b-2',
      active ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground',
    )}
  >
    {children}
  </button>
);

const EditProfileDialog = ({
  open,
  onOpenChange,
  profile,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  profile: any;
}) => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const [form, setForm] = useState({
    display_name: profile.display_name ?? '',
    bio: profile.bio ?? '',
  });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const onSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      let avatar_url = profile.avatar_url;
      if (avatarFile) {
        const ext = avatarFile.name.split('.').pop() || 'jpg';
        const path = `${user.id}/avatar-${Date.now()}.${ext}`;
        const { error } = await supabase.storage.from('avatars').upload(path, avatarFile, { upsert: true });
        if (error) throw error;
        avatar_url = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
      }
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: form.display_name.trim().slice(0, 60) || null,
          bio: form.bio.trim().slice(0, 200) || null,
          avatar_url,
        })
        .eq('id', user.id);
      if (error) throw error;
      toast({ title: 'Profilo aggiornato' });
      qc.invalidateQueries({ queryKey: ['profile-page'] });
      qc.invalidateQueries({ queryKey: ['profile'] });
      onOpenChange(false);
    } catch (e) {
      toast({ title: 'Errore', description: (e as Error).message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl">
        <DialogHeader><DialogTitle>Modifica profilo</DialogTitle></DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col items-center gap-2">
            <Avatar className="h-20 w-20">
              <AvatarImage src={avatarFile ? URL.createObjectURL(avatarFile) : profile.avatar_url ?? undefined} />
              <AvatarFallback>{profile.username.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <label className="cursor-pointer text-xs font-semibold text-primary">
              Cambia avatar
              <input type="file" accept="image/*" className="hidden" onChange={(e) => setAvatarFile(e.target.files?.[0] ?? null)} />
            </label>
          </div>
          <div>
            <Label>Nome visualizzato</Label>
            <Input value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} maxLength={60} className="mt-1.5" />
          </div>
          <div>
            <Label>Bio</Label>
            <Textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} maxLength={200} className="mt-1.5" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Annulla</Button>
          <Button onClick={onSave} disabled={saving} className="bg-gradient-brand text-white shadow-glow-pink">{saving ? 'Salvataggio...' : 'Salva'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default Profile;