import { useEffect, useMemo, useRef, useState } from 'react';
import YouTube from 'react-youtube';
import { subscribe } from '@/lib/event';
import { LOFI_PLAY_ALL, LOFI_PAUSE_ALL } from '@/constants/events';

import { Modal } from '@/components/modal/modal';

import styles from './lofi.module.css';
import { padNumber } from '@/helpers/number';

interface LofiProps {
  onClose: () => void;
  show: boolean;
}

const videos = [
  {
    channel: 'Lofi Girl',
    id: 'jfKfPfyJRdk',
    title: 'lofi hip hop radio',
  },
  {
    channel: 'Lofi Girl',
    id: '4xDzrJKXOOY',
    title: 'synthwave radio',
  },
  {
    channel: 'Lofi Girl',
    id: 'P6Segk8cr-c',
    title: 'sad lofi radio',
  },
  {
    channel: 'Lofi Girl',
    id: 'S_MOd40zlYU',
    title: 'dark ambient radio',
  },
  {
    channel: 'Lofi Girl',
    id: 'TtkFsfOP9QI',
    title: 'peaceful piano radio',
  },
];

export function LofiModal({ onClose, show }: LofiProps) {
  const [isAccepted, setIsAccepted] = useState(false);
  const playersRef = useRef<Record<string, any>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const opts = useMemo(
    () => ({
      playerVars: {
        playsinline: 1,
        modestbranding: 1,
        rel: 0,
        fs: 0,
        iv_load_policy: 3,
      },
    }),
    [],
  );

  // Respond to global play/pause requests from the main Play button.
  useEffect(() => {
    const unsubPlay = subscribe(LOFI_PLAY_ALL, () => {
      const players = playersRef.current;
      if (activeId && players[activeId]) {
        try {
          players[activeId].playVideo?.();
          return;
        } catch {}
      }
      // Fallback: do not start all; pick the first available
      const any = Object.values(players)[0];
      try {
        any?.playVideo?.();
      } catch {}
    });

    const unsubPause = subscribe(LOFI_PAUSE_ALL, () => {
      const players = Object.values(playersRef.current);
      players.forEach(p => {
        try {
          p.pauseVideo?.();
        } catch {}
      });
    });

    return () => {
      unsubPlay?.();
      unsubPause?.();
    };
  }, [activeId]);

  // Removed aggressive auto-play on visibility change to avoid fighting user intent.

  return (
    <Modal persist show={show} onClose={onClose}>
      <h1 className={styles.title}>Lofi Music Player</h1>

      {!isAccepted ? (
        <div className={styles.notice}>
          <p>
            This feature plays music using embedded YouTube videos. By
            continuing, you agree to connect to YouTube, which may collect data
            in accordance with their privacy policy. We do not control or track
            this data.
          </p>

          <div className={styles.buttons}>
            <button onClick={onClose}>Cancel</button>
            <button
              className={styles.primary}
              onClick={() => setIsAccepted(true)}
            >
              Continue
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.videos}>
          {videos.map((video, index) => (
            <div className={styles.video} key={video.id}>
              <h2>
                <span className={styles.index}>{padNumber(index + 1, 2)}</span>{' '}
                <strong>{video.channel}</strong> <span>/</span> {video.title}
              </h2>
              <div className={styles.container}>
                <YouTube
                  iframeClassName={styles.iframe}
                  videoId={video.id}
                  opts={opts}
                  onReady={(e: any) => {
                    const iframe = e?.target?.getIframe?.();
                    if (iframe) {
                      try {
                        iframe.setAttribute(
                          'allow',
                          'autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share',
                        );
                        iframe.setAttribute('playsinline', '1');
                      } catch {}
                    }
                    playersRef.current[video.id] = e.target;
                  }}
                  onStateChange={(e: any) => {
                    // 1 = PLAYING
                    if (e?.data === 1) setActiveId(video.id);
                  }}
                  onError={() => {
                    delete playersRef.current[video.id];
                  }}
                  onEnd={() => {
                    delete playersRef.current[video.id];
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
