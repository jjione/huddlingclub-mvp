export function mountBasketOpening(options: {
  logoSlot: HTMLElement;
  loginArea: HTMLElement;
  needsLogin?: boolean;
  onReady?: () => void;
}): () => void;
