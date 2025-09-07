import { useCallback, useEffect, useRef, useState } from 'react';
import { useSoundStore } from '@/stores/sound';

import { useSSR } from '@/hooks/use-ssr';
import { useDarkTheme } from '@/hooks/use-dark-theme';
import { dispatch } from '@/lib/event';
import { LOFI_PLAY_ALL, LOFI_PAUSE_ALL } from '@/constants/events';

const metadata: MediaMetadataInit = {
  artist: 'Moodist',
  title: 'Ambient Sounds for Focus and Calm',
};

export function MediaSessionTrack() {
  const { isBrowser } = useSSR();
  const isDarkTheme = useDarkTheme();
  const [isGenerated, setIsGenerated] = useState(false);
  const isPlaying = useSoundStore(state => state.isPlaying);
  const play = useSoundStore(state => state.play);
  const pause = useSoundStore(state => state.pause);
  const masterAudioSoundRef = useRef<HTMLAudioElement>(null);
  const hasTriedUnlockRef = useRef(false);
  const artworkURL = isDarkTheme ? '/logo-dark.png' : '/logo-light.png';

  const generateSilence = useCallback(async () => {
    if (!masterAudioSoundRef.current) return;
    masterAudioSoundRef.current.src = '/sounds/silence.mp3';
    setIsGenerated(true);
  }, []);

  useEffect(() => {
    if (!isBrowser || !isGenerated) return;
    if (!isPlaying) return;
    if (!('mediaSession' in navigator)) return;
    // @ts-ignore
    const MM: any = (window as any).MediaMetadata;
    if (!MM) return;

    try {
      navigator.mediaSession.metadata = new MM({
        ...metadata,
        artwork: [
          {
            sizes: '200x200',
            src: artworkURL,
            type: 'image/png',
          },
        ],
      });
    } catch {
      // Ignore metadata errors
    }
  }, [artworkURL, isBrowser, isDarkTheme, isGenerated, isPlaying]);

  // Keep Media Session playback state and actions in sync with app state.
  useEffect(() => {
    if (!isBrowser) return;
    try {
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => {
        play();
        dispatch(LOFI_PLAY_ALL);
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        pause();
        dispatch(LOFI_PAUSE_ALL);
      });
    } catch {
      // Ignore unsupported environments
    }
  }, [isBrowser, isPlaying, pause, play]);

  useEffect(() => {
    generateSilence();
  }, [generateSilence]);

  /**
   * iOS Safari requires a user gesture to start media playback. Ensure the
   * silent anchor audio is started on the first user interaction to keep the
   * audio session active in background. This maximizes chances that WebAudio
   * (Howler) continues playing when the app is backgrounded.
   */
  useEffect(() => {
    if (!isBrowser) return;

    const tryUnlock = async () => {
      if (hasTriedUnlockRef.current) return;
      hasTriedUnlockRef.current = true;
      const el = masterAudioSoundRef.current;
      if (!el) return;
      try {
        await el.play();
      } catch {
        // Ignore; we'll retry on explicit play.
      }
    };

    const events: Array<keyof WindowEventMap> = [
      'pointerdown',
      'touchstart',
      'keydown',
      'click',
    ];

    events.forEach(ev => window.addEventListener(ev, tryUnlock, { passive: true } as any));

    return () => {
      events.forEach(ev => window.removeEventListener(ev, tryUnlock as any));
    };
  }, [isBrowser]);

  const startMasterAudio = useCallback(async () => {
    if (!masterAudioSoundRef.current) return;
    if (!masterAudioSoundRef.current.paused) return;

    try {
      await masterAudioSoundRef.current.play();
    } catch {
      // Do nothing
    }
  }, []);

  const stopMasterAudio = useCallback(() => {
    if (!masterAudioSoundRef.current) return;
    // Keep the silent anchor running to preserve background playback.
    // We no longer pause or unload it to avoid iOS suspending WebAudio.
  }, []);

  useEffect(() => {
    if (!isGenerated) return;
    if (!masterAudioSoundRef.current) return;
    // Keep the anchor running to maintain background playback capability,
    // regardless of current ambient state. This avoids session drops when
    // mixing with other sources like YouTube.
    startMasterAudio();
  }, [isGenerated, startMasterAudio]);

  useEffect(() => {
    const masterAudioSound = masterAudioSoundRef.current;

    return () => {
      masterAudioSound?.pause();

      navigator.mediaSession.setActionHandler('play', null);
      navigator.mediaSession.setActionHandler('pause', null);
      navigator.mediaSession.playbackState = 'none';

      // No additional cleanup.
    };
  }, []);

  // If Safari pauses the anchor on background, attempt to restart it.
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        startMasterAudio();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [startMasterAudio]);

  return (
    <audio
      id="media-session-track"
      loop
      preload="auto"
      playsInline
      aria-hidden="true"
      ref={masterAudioSoundRef}
    />
  );
}
