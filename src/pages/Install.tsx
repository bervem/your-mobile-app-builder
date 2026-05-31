import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Share, PlusSquare, Smartphone, Tv } from 'lucide-react';
import { Button } from '@/components/ui/button';

const Install = () => {
  const navigate = useNavigate();
  const [deferred, setDeferred] = useState<any>(null);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    setIsIOS(/iPad|iPhone|iPod/.test(navigator.userAgent));
    const handler = (e: any) => {
      e.preventDefault();
      setDeferred(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-background">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-border bg-background/95 px-3 py-3 backdrop-blur" style={{ paddingTop: 'max(env(safe-area-inset-top), 12px)' }}>
        <button onClick={() => navigate(-1)} className="p-1" aria-label="Indietro"><ArrowLeft className="h-5 w-5" /></button>
        <h1 className="font-display text-xl font-bold">Installa l'app</h1>
      </header>

      <div className="flex flex-1 flex-col items-center px-6 py-8">
        <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-brand shadow-glow-pink">
          <Tv className="h-12 w-12 text-white" strokeWidth={2.5} />
        </div>
        <h2 className="font-display text-2xl font-bold">Social TV nella tua tasca</h2>
        <p className="mt-2 max-w-xs text-center text-sm text-muted-foreground">
          Aggiungi Social TV alla schermata Home per un'esperienza full-screen come una vera app.
        </p>

        {deferred && (
          <Button
            onClick={async () => {
              deferred.prompt();
              const { outcome } = await deferred.userChoice;
              if (outcome === 'accepted') setDeferred(null);
            }}
            className="mt-6 h-12 rounded-xl bg-gradient-brand px-8 text-base font-semibold shadow-glow-pink"
          >
            <Smartphone className="mr-2 h-4 w-4" /> Installa ora
          </Button>
        )}

        <div className="mt-8 w-full max-w-sm rounded-2xl bg-card p-5">
          {isIOS ? (
            <>
              <h3 className="mb-3 font-display text-lg font-semibold">Su iPhone (Safari)</h3>
              <Step n={1} icon={<Share className="h-4 w-4" />}>Tocca il pulsante <strong>Condividi</strong> in basso</Step>
              <Step n={2} icon={<PlusSquare className="h-4 w-4" />}>Scorri e tocca <strong>"Aggiungi a Home"</strong></Step>
              <Step n={3} icon={<Tv className="h-4 w-4" />}>Conferma e apri Social TV dalla Home</Step>
            </>
          ) : (
            <>
              <h3 className="mb-3 font-display text-lg font-semibold">Su Android (Chrome)</h3>
              <Step n={1}>Tocca il menu <strong>⋮</strong> in alto a destra</Step>
              <Step n={2}>Scegli <strong>"Installa app"</strong> o <strong>"Aggiungi a schermata Home"</strong></Step>
              <Step n={3}>Conferma e trovi Social TV nella Home</Step>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const Step = ({ n, icon, children }: any) => (
  <div className="mb-2 flex items-start gap-3">
    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
      {n}
    </div>
    <p className="text-sm">{icon && <span className="mr-1 inline-flex align-middle text-primary">{icon}</span>}{children}</p>
  </div>
);

export default Install;