import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, Send } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { it } from 'date-fns/locale';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

interface Props {
  videoId: string | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

export const CommentSheet = ({ videoId, open, onOpenChange }: Props) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [text, setText] = useState('');

  const { data: comments = [], isLoading } = useQuery({
    queryKey: ['comments', videoId],
    enabled: !!videoId && open,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('comments')
        .select('id, text, created_at, user_id, profiles!comments_user_id_fkey (username, avatar_url)')
        .eq('video_id', videoId!)
        .is('parent_id', null)
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

  const addComment = useMutation({
    mutationFn: async (txt: string) => {
      if (!user || !videoId) throw new Error('Devi accedere');
      const { error } = await supabase.from('comments').insert({
        text: txt,
        video_id: videoId,
        user_id: user.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setText('');
      qc.invalidateQueries({ queryKey: ['comments', videoId] });
      qc.invalidateQueries({ queryKey: ['video-stats', videoId] });
    },
    onError: (e: Error) => toast({ title: 'Errore', description: e.message, variant: 'destructive' }),
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[80dvh] rounded-t-3xl border-border bg-card p-0">
        <SheetHeader className="border-b border-border px-4 py-3">
          <SheetTitle className="text-center text-base font-semibold">
            {comments.length} commenti
          </SheetTitle>
        </SheetHeader>

        <div className="flex h-[calc(80dvh-130px)] flex-col gap-4 overflow-y-auto px-4 py-4">
          {isLoading && <Loader2 className="mx-auto mt-8 h-6 w-6 animate-spin text-primary" />}
          {!isLoading && comments.length === 0 && (
            <p className="mt-12 text-center text-sm text-muted-foreground">
              Nessun commento. Scrivi il primo!
            </p>
          )}
          {comments.map((c: any) => (
            <div key={c.id} className="flex gap-3">
              <Avatar className="h-9 w-9">
                <AvatarImage src={c.profiles?.avatar_url ?? undefined} />
                <AvatarFallback>{c.profiles?.username?.slice(0, 2).toUpperCase() ?? '??'}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <p className="text-xs font-semibold text-muted-foreground">
                  @{c.profiles?.username ?? 'utente'} ·{' '}
                  {formatDistanceToNow(new Date(c.created_at), { addSuffix: false, locale: it })}
                </p>
                <p className="mt-0.5 text-sm">{c.text}</p>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const t = text.trim();
            if (!t) return;
            if (t.length > 1000) {
              toast({ title: 'Troppo lungo', variant: 'destructive' });
              return;
            }
            addComment.mutate(t);
          }}
          className="absolute bottom-0 left-0 right-0 flex items-center gap-2 border-t border-border bg-card px-3 py-3"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 0.75rem)' }}
        >
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={user ? 'Aggiungi un commento...' : 'Accedi per commentare'}
            disabled={!user || addComment.isPending}
            maxLength={1000}
            className="h-11 flex-1 rounded-full border-0 bg-muted"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!text.trim() || !user || addComment.isPending}
            className="h-11 w-11 shrink-0 rounded-full bg-gradient-brand"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
};