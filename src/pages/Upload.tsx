import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Loader2, Upload as UploadIcon, X, Film } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { generateThumbnail } from '@/lib/supabase-helpers';

const MAX_SIZE = 50 * 1024 * 1024; // 50 MB
const MAX_DURATION = 180; // 3 min

const schema = z.object({
  title: z.string().trim().min(1, 'Titolo obbligatorio').max(120),
  description: z.string().trim().max(1000).optional(),
  tags: z.string().trim().max(200).optional(),
});

const Upload = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileInput = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [thumbBlob, setThumbBlob] = useState<Blob | null>(null);
  const [duration, setDuration] = useState(0);
  const [form, setForm] = useState({ title: '', description: '', tags: '', isPublic: true });
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const onPick = async (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith('video/')) {
      toast({ title: 'Formato non valido', description: 'Solo file video', variant: 'destructive' });
      return;
    }
    if (f.size > MAX_SIZE) {
      toast({ title: 'File troppo grande', description: 'Massimo 50 MB', variant: 'destructive' });
      return;
    }
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    try {
      const { blob, durationSeconds } = await generateThumbnail(f);
      if (durationSeconds > MAX_DURATION) {
        toast({ title: 'Video troppo lungo', description: `Massimo ${MAX_DURATION}s`, variant: 'destructive' });
        setFile(null);
        setPreviewUrl('');
        return;
      }
      setThumbBlob(blob);
      setDuration(durationSeconds);
    } catch (e) {
      console.error(e);
    }
  };

  const reset = () => {
    setFile(null);
    setPreviewUrl('');
    setThumbBlob(null);
    setDuration(0);
    setProgress(0);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !file) return;
    try {
      const parsed = schema.parse(form);
      setUploading(true);
      setProgress(10);

      const ext = file.name.split('.').pop() || 'mp4';
      const ts = Date.now();
      const videoPath = `${user.id}/${ts}.${ext}`;
      const thumbPath = `${user.id}/${ts}.jpg`;

      const { error: vErr } = await supabase.storage.from('videos').upload(videoPath, file, {
        contentType: file.type,
        upsert: false,
      });
      if (vErr) throw vErr;
      setProgress(70);

      let thumbnailUrl: string | null = null;
      if (thumbBlob) {
        const { error: tErr } = await supabase.storage
          .from('thumbnails')
          .upload(thumbPath, thumbBlob, { contentType: 'image/jpeg', upsert: false });
        if (!tErr) {
          thumbnailUrl = supabase.storage.from('thumbnails').getPublicUrl(thumbPath).data.publicUrl;
        }
      }
      setProgress(85);

      const fileUrl = supabase.storage.from('videos').getPublicUrl(videoPath).data.publicUrl;

      const tagsArr = (parsed.tags ?? '')
        .split(/[,\s]+/)
        .map((t) => t.replace(/^#/, '').trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 10);

      const { error: dbErr } = await supabase.from('videos').insert({
        user_id: user.id,
        title: parsed.title,
        description: parsed.description || null,
        tags: tagsArr,
        file_url: fileUrl,
        thumbnail_url: thumbnailUrl,
        duration_seconds: duration,
        is_public: form.isPublic,
      });
      if (dbErr) throw dbErr;

      setProgress(100);
      toast({ title: 'Pubblicato!', description: 'Il tuo video è online.' });
      navigate('/profile');
    } catch (err) {
      const msg = err instanceof z.ZodError ? err.errors[0].message : err instanceof Error ? err.message : 'Errore';
      toast({ title: 'Errore', description: msg, variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  };

  if (!user) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
        <Film className="h-16 w-16 text-primary" />
        <h2 className="font-display text-2xl font-bold">Accedi per caricare</h2>
        <Button onClick={() => navigate('/auth')} className="bg-gradient-brand">Accedi</Button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-background">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-background/90 px-4 py-3 backdrop-blur" style={{ paddingTop: 'max(env(safe-area-inset-top), 12px)' }}>
        <h1 className="font-display text-xl font-bold">Carica video</h1>
        {file && (
          <button onClick={reset} className="text-muted-foreground" aria-label="Annulla">
            <X className="h-5 w-5" />
          </button>
        )}
      </header>

      <div className="flex-1 px-4 py-5">
        {!file ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() => fileInput.current?.click()}
            className="flex aspect-[9/16] max-h-[60dvh] cursor-pointer flex-col items-center justify-center gap-4 rounded-3xl border-2 border-dashed border-border bg-muted/40 transition-colors hover:border-primary/50"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-brand shadow-glow-pink">
              <UploadIcon className="h-7 w-7 text-white" />
            </div>
            <div className="text-center">
              <p className="font-display text-lg font-semibold">Tocca per caricare</p>
              <p className="mt-1 text-xs text-muted-foreground">MP4 / MOV · max 50 MB · max 3 min</p>
            </div>
          </motion.div>
        ) : (
          <form onSubmit={onSubmit} className="flex flex-col gap-5">
            <div className="mx-auto aspect-[9/16] w-40 overflow-hidden rounded-2xl bg-black shadow-elevated">
              <video src={previewUrl} className="h-full w-full object-cover" playsInline muted loop autoPlay />
            </div>

            <div>
              <Label htmlFor="title">Titolo</Label>
              <Input
                id="title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Dai un titolo accattivante"
                maxLength={120}
                className="mt-1.5 h-11 rounded-xl"
              />
            </div>

            <div>
              <Label htmlFor="desc">Descrizione</Label>
              <Textarea
                id="desc"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Racconta il tuo momento TV..."
                maxLength={1000}
                className="mt-1.5 min-h-[80px] rounded-xl"
              />
            </div>

            <div>
              <Label htmlFor="tags">Tag (separati da spazio)</Label>
              <Input
                id="tags"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                placeholder="#serie #comedy #live"
                maxLength={200}
                className="mt-1.5 h-11 rounded-xl"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl bg-muted/50 px-4 py-3">
              <div>
                <p className="text-sm font-semibold">Pubblico</p>
                <p className="text-xs text-muted-foreground">Visibile a tutti su Social TV</p>
              </div>
              <Switch checked={form.isPublic} onCheckedChange={(v) => setForm({ ...form, isPublic: v })} />
            </div>

            {uploading && (
              <div className="rounded-xl bg-muted p-3">
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Caricamento... {progress}%
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-background">
                  <div className="h-full bg-gradient-brand transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            <Button
              type="submit"
              disabled={uploading}
              className="h-12 rounded-xl bg-gradient-brand text-base font-semibold shadow-glow-pink"
            >
              {uploading ? 'Pubblicazione...' : 'Pubblica'}
            </Button>
          </form>
        )}

        <input
          ref={fileInput}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => onPick(e.target.files?.[0])}
        />
      </div>
    </div>
  );
};

export default Upload;