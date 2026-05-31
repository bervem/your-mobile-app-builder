import { NavLink, useLocation } from 'react-router-dom';
import { Home, Compass, Plus, Bell, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const tabs = [
  { to: '/', icon: Home, label: 'Home' },
  { to: '/discover', icon: Compass, label: 'Scopri' },
  { to: '/upload', icon: Plus, label: 'Carica', center: true },
  { to: '/notifications', icon: Bell, label: 'Notifiche' },
  { to: '/profile', icon: User, label: 'Profilo' },
];

export const BottomNav = () => {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const isFeed = pathname === '/';

  const { data: unread = 0 } = useQuery({
    queryKey: ['notifications', 'unread', user?.id],
    enabled: !!user?.id,
    refetchInterval: 30_000,
    queryFn: async () => {
      const { count } = await supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user!.id)
        .eq('read', false);
      return count ?? 0;
    },
  });

  return (
    <nav
      className={cn(
        'relative z-40 flex h-[64px] shrink-0 items-center justify-around border-t backdrop-blur-xl',
        isFeed
          ? 'border-white/10 bg-black/60'
          : 'border-border bg-background/90',
      )}
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {tabs.map(({ to, icon: Icon, label, center }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            cn(
              'group relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors',
              isFeed ? 'text-white/70' : 'text-muted-foreground',
              isActive && (isFeed ? 'text-white' : 'text-foreground'),
            )
          }
        >
          {({ isActive }) => (
            <>
              {center ? (
                <div className="flex h-9 w-12 items-center justify-center rounded-xl bg-gradient-brand shadow-glow-pink">
                  <Icon className="h-5 w-5 text-white" strokeWidth={2.5} />
                </div>
              ) : (
                <div className="relative">
                  <Icon className={cn('h-6 w-6', isActive && 'fill-current')} strokeWidth={isActive ? 2.5 : 2} />
                  {to === '/notifications' && unread > 0 && (
                    <span className="absolute -right-1.5 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                      {unread > 99 ? '99+' : unread}
                    </span>
                  )}
                </div>
              )}
              {!center && <span>{label}</span>}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
};