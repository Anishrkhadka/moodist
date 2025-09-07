import { useCallback, useEffect } from 'react';
import { BiPause, BiPlay } from 'react-icons/bi/index';
import { useHotkeys } from 'react-hotkeys-hook';

import { useSoundStore } from '@/stores/sound';
import { useSnackbar } from '@/contexts/snackbar';
import { cn } from '@/helpers/styles';

import styles from './play.module.css';
import { dispatch } from '@/lib/event';
import { LOFI_PLAY_ALL, LOFI_PAUSE_ALL } from '@/constants/events';

export function PlayButton() {
  const isPlaying = useSoundStore(state => state.isPlaying);
  const pause = useSoundStore(state => state.pause);
  const toggle = useSoundStore(state => state.togglePlay);
  const noSelected = useSoundStore(state => state.noSelected());
  const locked = useSoundStore(state => state.locked);

  const showSnackbar = useSnackbar();

  const handleToggle = useCallback(() => {
    if (locked) return;

    if (noSelected) return showSnackbar('Please first select a sound to play.');

    // If currently playing, we are going to pause; otherwise we will play.
    if (isPlaying) {
      dispatch(LOFI_PAUSE_ALL);
    } else {
      dispatch(LOFI_PLAY_ALL);
    }

    toggle();
  }, [showSnackbar, toggle, noSelected, locked, isPlaying]);

  useEffect(() => {
    if (isPlaying && noSelected) {
      dispatch(LOFI_PAUSE_ALL);
      pause();
    }
  }, [isPlaying, pause, noSelected]);

  useHotkeys('shift+space', handleToggle, {}, [handleToggle]);

  return (
    <button
      aria-disabled={noSelected}
      className={cn(styles.playButton, noSelected && styles.disabled)}
      onClick={handleToggle}
    >
      {isPlaying ? (
        <>
          <span aria-hidden="true">
            <BiPause />
          </span>{' '}
          Pause
        </>
      ) : (
        <>
          <span aria-hidden="true">
            <BiPlay />
          </span>{' '}
          Play
        </>
      )}
    </button>
  );
}
