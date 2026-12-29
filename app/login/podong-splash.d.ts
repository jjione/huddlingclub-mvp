export function mountPodongSplash(
  slot: HTMLElement,
  options?: {
    play?: boolean;
    controls?: HTMLElement | null;
    onDone?: () => void;
  },
): () => void;
