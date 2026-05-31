import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart, MessageCircle, UserPlus, Film, Bell } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { it } from 'date-fns/locale';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const ICONS: Record<string, any> = {
  like: Heart,
  comment: MessageCircle,
  follow: UserPlus,
  new_video: Film,
};
const COLORS: Record<string, string> = {
  like: 'text-primary',
  comment: 'text-secondary',
  follow: 'text-accent',
  new_video: 'text-neon-yellow',
};
const TEXT: Record<string, string> = {
  like: 'ha messo mi piace al tuo video',
  comment: 'ha commentato il tuo video',
  follow: 'ha iniziato a seguirti',
  new_video: 'ha pubblicato un nuovo video',
};

const Notifications = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['notifications', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('id, type, video_id, read, created_at, actor:profiles!notifications_actor_id_fkey (username, avatar_url)')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

  // mark all read on view
  useEffect(() => {
    if (!user) return;
    supabase.from('notifications').update({ read: true }).eq('user_id', user.id).eq('read', false).then(() => {
      qc.invalidateQueries({ queryKey: ['notifications', 'unread', user.id] });
    });
  }, [user, items.length]);

  if (!user) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
        <Bell className="h-12 w-12 text-muted-foreground" />
        <p>Accedi per vedere le notifiche</p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-background/95 px-4 py-3 backdrop-blur" style={{ paddingTop: 'max(env(safe-area-inset-top), 12px)' }}>
        <h1 className="font-display text-2xl font-bold">Notifiche</h1>
      </header>

      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Caricamento...</p>
        ) : items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <Bell className="h-12 w-12 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Nessuna notifica per ora</p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {items.map((n: any) => {
              const Icon = ICONS[n.type] ?? Bell;
              const actor = n.actor;
              return (
                <li
                  key={n.id}
                  onClick={() =>
                    n.video_id
                      ? navigate(`/video/${n.video_id}`)
                      : actor?.username && navigate(`/profile/${actor.username}`)
                  }
                  className="flex cursor-pointer items-center gap-3 px-4 py-3 active:bg-muted"
                >
                  <div className="relative">
                    <Avatar className="h-11 w-11">
                      <AvatarImage src={actor?.avatar_url ?? undefined} />
                      <AvatarFallback>{actor?.username?.slice(0, 2).toUpperCase() ?? '??'}</AvatarFallback>
                    </Avatar>
                    <div className={`absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-background ${COLORS[n.type]}`}>
                      <Icon className={`h-3 w-3 ${n.type === 'like' ? 'fill-current' : ''}`} />
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm">
                      <span className="font-semibold">@{actor?.username ?? 'utente'}</span>{' '}
                      <span className="text-muted-foreground">{TEXT[n.type]}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: it })}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

export default Notifications;