import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Tv } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

const loginSchema = z.object({
  email: z.string().trim().email('Email non valida').max(255),
  password: z.string().min(6, 'Almeno 6 caratteri').max(72),
});
const signupSchema = loginSchema.extend({
  username: z
    .string()
    .trim()
    .min(3, 'Almeno 3 caratteri')
    .max(20, 'Massimo 20')
    .regex(/^[a-z0-9_]+$/i, 'Solo lettere, numeri e _'),
});

const Auth = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', username: '' });

  if (user) return <Navigate to="/" replace />;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'signup') {
        const parsed = signupSchema.parse(form);
        const { error } = await supabase.auth.signUp({
          email: parsed.email,
          password: parsed.password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: { username: parsed.username, display_name: parsed.username },
          },
        });
        if (error) throw error;
        toast({ title: 'Benvenuto su Social TV!', description: 'Account creato con successo.' });
        navigate('/', { replace: true });
      } else {
        const parsed = loginSchema.parse({ email: form.email, password: form.password });
        const { error } = await supabase.auth.signInWithPassword({
          email: parsed.email,
          password: parsed.password,
        });
        if (error) throw error;
        navigate('/', { replace: true });
      }
    } catch (err) {
      const msg = err instanceof z.ZodError ? err.errors[0].message : err instanceof Error ? err.message : 'Errore';
      toast({ title: 'Ops', description: msg, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-background px-6 pb-10 pt-16">
      {/* Decorative background */}
      <div className="pointer-events-none absolute inset-0 opacity-30">
        <div className="absolute -left-20 top-10 h-72 w-72 rounded-full bg-primary blur-3xl" />
        <div className="absolute -right-20 top-40 h-72 w-72 rounded-full bg-secondary blur-3xl" />
        <div className="absolute bottom-0 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-accent blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 mx-auto flex w-full max-w-sm flex-1 flex-col"
      >
        <div className="mb-10 flex flex-col items-center gap-3">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-brand shadow-glow-pink">
            <Tv className="h-8 w-8 text-white" strokeWidth={2.5} />
          </div>
          <h1 className="font-display text-4xl font-bold tracking-tight">
            Social <span className="text-gradient-brand">TV</span>
          </h1>
          <p className="text-center text-sm text-muted-foreground">
            Condividi i tuoi momenti TV preferiti
          </p>
        </div>

        <div className="mb-6 flex rounded-full bg-muted p-1">
          {(['login', 'signup'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`flex-1 rounded-full py-2 text-sm font-medium transition-all ${
                mode === m ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground'
              }`}
            >
              {m === 'login' ? 'Accedi' : 'Registrati'}
            </button>
          ))}
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          {mode === 'signup' && (
            <div>
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="il_tuo_username"
                autoComplete="username"
                className="mt-1.5 h-12 rounded-xl"
              />
            </div>
          )}
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="tu@esempio.it"
              autoComplete="email"
              className="mt-1.5 h-12 rounded-xl"
            />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              className="mt-1.5 h-12 rounded-xl"
            />
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="mt-2 h-12 rounded-xl bg-gradient-brand text-base font-semibold shadow-glow-pink hover:opacity-90"
          >
            {loading ? 'Attendere...' : mode === 'login' ? 'Accedi' : 'Crea account'}
          </Button>
        </form>

        <p className="mt-8 text-center text-xs text-muted-foreground">
          Continuando accetti termini di servizio e privacy.
        </p>
      </motion.div>
    </div>
  );
};

export default Auth;