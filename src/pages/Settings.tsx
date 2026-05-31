import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Moon, Sun, LogOut, Trash2, Smartphone, Shield, Bell } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';

const Settings = () => {
  const { signOut, user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [light, setLight] = useState(() => document.documentElement.classList.contains('light'));

  useEffect(() => {
    const saved = localStorage.getItem('socialtv-theme');
    if (saved === 'light') {
      document.documentElement.classList.add('light');
      setLight(true);
    }
  }, []);

  const toggleTheme = (v: boolean) => {
    setLight(v);
    if (v) {
      document.documentElement.classList.add('light');
      localStorage.setItem('socialtv-theme', 'light');
    } else {
      document.documentElement.classList.remove('light');
      localStorage.setItem('socialtv-theme', 'dark');
    }
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-background">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-border bg-background/95 px-3 py-3 backdrop-blur" style={{ paddingTop: 'max(env(safe-area-inset-top), 12px)' }}>
        <button onClick={() => navigate(-1)} className="p-1" aria-label="Indietro"><ArrowLeft className="h-5 w-5" /></button>
        <h1 className="font-display text-xl font-bold">Impostazioni</h1>
      </header>

      <div className="flex flex-col gap-1 p-3">
        <Section title="Aspetto">
          <Row icon={light ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />} label="Modalità chiara">
            <Switch checked={light} onCheckedChange={toggleTheme} />
          </Row>
        </Section>

        <Section title="App">
          <LinkRow icon={<Smartphone className="h-5 w-5" />} label="Installa Social TV" onClick={() => navigate('/install')} />
          <LinkRow icon={<Bell className="h-5 w-5" />} label="Notifiche" onClick={() => navigate('/notifications')} />
          <LinkRow icon={<Shield className="h-5 w-5" />} label="Privacy" onClick={() => toast({ title: 'In arrivo' })} />
        </Section>

        {user && (
          <Section title="Account">
            <p className="px-3 pb-3 pt-1 text-xs text-muted-foreground">{user.email}</p>
            <button
              onClick={async () => { await signOut(); navigate('/auth', { replace: true }); }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-destructive active:bg-muted"
            >
              <LogOut className="h-5 w-5" /> Esci
            </button>
            <button
              onClick={() => toast({ title: 'Contatta supporto', description: 'Per eliminare l\'account scrivi al supporto.' })}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-destructive active:bg-muted"
            >
              <Trash2 className="h-5 w-5" /> Elimina account
            </button>
          </Section>
        )}

        <p className="mt-4 text-center text-xs text-muted-foreground">Social TV v1.0 · MVP</p>
      </div>
    </div>
  );
};

const Section = ({ title, children }: any) => (
  <div className="mb-3 overflow-hidden rounded-2xl bg-card">
    <p className="px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
    <div className="px-1 pb-1">{children}</div>
  </div>
);
const Row = ({ icon, label, children }: any) => (
  <div className="flex items-center gap-3 rounded-xl px-3 py-3">
    <div className="text-muted-foreground">{icon}</div>
    <span className="flex-1 text-sm font-medium">{label}</span>
    {children}
  </div>
);
const LinkRow = ({ icon, label, onClick }: any) => (
  <button onClick={onClick} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium active:bg-muted">
    <div className="text-muted-foreground">{icon}</div>
    <span className="flex-1">{label}</span>
  </button>
);

export default Settings;