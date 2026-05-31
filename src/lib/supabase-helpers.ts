import { supabase } from '@/integrations/supabase/client';

export const getPublicUrl = (bucket: 'videos' | 'thumbnails' | 'avatars', path: string) => {
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
};

export const generateThumbnail = (videoFile: File): Promise<{ blob: Blob; durationSeconds: number }> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = URL.createObjectURL(videoFile);

    video.onloadedmetadata = () => {
      // Seek to 1 second or middle of clip
      const seekTo = Math.min(1, video.duration / 2);
      video.currentTime = seekTo;
    };

    video.onseeked = () => {
      const canvas = document.createElement('canvas');
      const maxDim = 720;
      const ratio = Math.min(maxDim / video.videoWidth, maxDim / video.videoHeight, 1);
      canvas.width = video.videoWidth * ratio;
      canvas.height = video.videoHeight * ratio;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas context unavailable'));
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(video.src);
          if (!blob) return reject(new Error('Thumbnail generation failed'));
          resolve({ blob, durationSeconds: video.duration });
        },
        'image/jpeg',
        0.85,
      );
    };

    video.onerror = () => reject(new Error('Video load failed'));
  });
};

export const formatCount = (n: number): string => {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, '')}K`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
};