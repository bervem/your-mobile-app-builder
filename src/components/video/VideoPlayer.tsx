import { useEffect, useRef, useState } from 'react';
import { useInView } from 'react-intersection-observer';
import { Play, Volume2, VolumeX } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUiStore } from '@/store/ui';

interface Props {
  src: string;
  poster?: string;
  active: boolean;
  onView?: () => void;
  onDoubleTap?: () => void;
}

export const VideoPlayer = ({ src, poster, active, onView, onDoubleTap }: Props) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { ref: inViewRef, inView } = useInView({ threshold: 0.6 });
  const [paused, setPaused] = useState(false);
  const muted = useUiStore((s) => s.feedMuted);
  const setMuted = useUiStore((s) => s.setFeedMuted);
  const [hasViewed, setHasViewed] = useState(false);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (active && inView) {
      v.muted = muted;
      v.play().then(() => setPaused(false)).catch(() => {});
      if (!hasViewed) {
        setHasViewed(true);
        onView?.();
      }
    } else {
      v.pause();
      v.currentTime = 0;
    }
  }, [active, inView, muted]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play();
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  };

  const lastTap = useRef(0);
  const onTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 280) {
      onDoubleTap?.();
      lastTap.current = 0;
    } else {
      lastTap.current = now;
      setTimeout(() => {
        if (Date.now() - lastTap.current >= 280 && lastTap.current !== 0) {
          togglePlay();
          lastTap.current = 0;
        }
      }, 290);
    }
  };

  return (
    <div ref={inViewRef} className="relative h-full w-full overflow-hidden bg-black">
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        loop
        playsInline
        muted={muted}
        onClick={onTap}
        className="absolute inset-0 h-full w-full object-cover"
      />

      <AnimatePresence>
        {paused && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={togglePlay}
            className="absolute left-1/2 top-1/2 z-10 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 backdrop-blur"
            aria-label="Riproduci"
          >
            <Play className="h-10 w-10 fill-white text-white" />
          </motion.button>
        )}
      </AnimatePresence>

      <button
        onClick={(e) => {
          e.stopPropagation();
          setMuted(!muted);
        }}
        className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur"
        aria-label={muted ? 'Attiva audio' : 'Disattiva audio'}
      >
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </button>
    </div>
  );
};