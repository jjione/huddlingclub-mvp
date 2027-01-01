const screenMs = 450;
const cardMs = 400;
const smooth = "cubic-bezier(.32, 0, .2, 1)";
// Clear the previous text early within the same 450 ms transition.
const clearScreen = "cubic-bezier(.22, .7, .26, 1)";

// All the layers of a phone share one clock. Without JS only the result is visible.
export function playDemos(root: ParentNode) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stops = Array.from(
    root.querySelectorAll<HTMLElement>("[data-demo-ms]"),
    (phone) => {
      const duration = Number(phone.dataset.demoMs);
      let visible = false;
      let tracks: Animation[] = [];
      const build = () =>
        Array.from(phone.querySelectorAll<HTMLElement>("[data-cue]"), (el) => {
          const [start, end = duration] = el.dataset
            .cue!.split(",")
            .map(Number);
          const kind = el.dataset.effect;
          const transition = el.dataset.transition;
          const enterMs =
            transition === "screen"
              ? screenMs
              : transition === "card"
                ? cardMs
                : 300;
          const reset = duration - screenMs;
          const nested = el.parentElement?.closest("[data-cue]");
          // Reset child layers while their parent is hidden. Crossfade only the outer layers.
          const returnToStart = start === 0 && end < duration;
          const fadeOut = end === duration && !nested;
          const resetAt = reset / duration;
          const frame = (at: number, opacity: number, transform = "none") => ({
            offset: at / duration,
            opacity,
            transform,
            easing: transition ? smooth : "ease-out",
          });
          const keyframes =
            kind === "collapse"
              ? [
                  { offset: 0, height: "var(--peek-height)", opacity: 1 },
                  {
                    offset: start / duration,
                    height: "var(--peek-height)",
                    opacity: 1,
                    easing: "cubic-bezier(.38,0,.22,1)",
                  },
                  {
                    offset: (start + 300) / duration,
                    height: "0px",
                    opacity: 1,
                  },
                  { offset: resetAt, height: "0px", opacity: 1 },
                  { offset: resetAt, height: "var(--peek-height)", opacity: 1 },
                  { offset: 1, height: "var(--peek-height)", opacity: 1 },
                ]
              : kind === "hide"
                ? [
                    frame(0, 1),
                    frame(start, 1),
                    frame(start + 70, 1, "translateY(-2px) rotate(-4deg)"),
                    frame(start + 300, 1, "translateY(10px) rotate(7deg)"),
                    frame(reset, 1, "translateY(10px) rotate(7deg)"),
                    frame(reset, 1),
                    frame(duration, 1),
                  ]
                : kind === "tap"
                  ? [
                      frame(0, 0),
                      frame(start, 0, "scale(.5)"),
                      frame(start + 90, 1, "scale(.82)"),
                      frame(start + 300, 0, "scale(1.42)"),
                      frame(duration, 0),
                    ]
                  : [
                      ...(start
                        ? [
                            frame(0, 0),
                            frame(
                              start,
                              0,
                              kind === "pop"
                                ? "scale(.6)"
                                : kind === "fade"
                                  ? "none"
                                  : "translateY(16px)",
                            ),
                            ...(kind === "pop"
                              ? [frame(start + 210, 1, "scale(1.05)")]
                              : []),
                            frame(start + enterMs, 1),
                          ]
                        : [frame(0, 1)]),
                      ...(end < duration
                        ? [
                            {
                              ...frame(end, 1),
                              easing:
                                transition === "screen"
                                  ? clearScreen
                                  : "ease-out",
                            },
                            frame(
                              end + (transition === "screen" ? screenMs : 180),
                              0,
                            ),
                            ...(returnToStart
                              ? [
                                  { ...frame(reset, 0), easing: smooth },
                                  ...(nested ? [frame(reset, 1)] : []),
                                  frame(duration, 1),
                                ]
                              : [frame(duration, 0)]),
                          ]
                        : fadeOut
                          ? [
                              {
                                ...frame(reset, 1),
                                easing:
                                  transition === "screen"
                                    ? clearScreen
                                    : smooth,
                              },
                              frame(duration, 0),
                            ]
                          : [frame(duration, 1)]),
                    ];
          const anim = el.animate(keyframes, {
            duration,
            iterations: Infinity,
          });
          anim.pause();
          anim.currentTime = 0;
          return anim;
        });
      function sync() {
        if (reduced.matches) {
          tracks.forEach((a) => a.cancel());
          tracks = [];
          return;
        }
        if (visible && !document.hidden) {
          if (!tracks.length) tracks = build();
          tracks.forEach((a) => a.play());
        } else tracks.forEach((a) => a.pause());
      }
      const observer = new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting && entry.intersectionRatio >= 0.12;
          sync();
        },
        { threshold: [0, 0.12] },
      );
      observer.observe(phone);
      reduced.addEventListener("change", sync);
      document.addEventListener("visibilitychange", sync);
      return () => {
        observer.disconnect();
        reduced.removeEventListener("change", sync);
        document.removeEventListener("visibilitychange", sync);
        tracks.forEach((a) => a.cancel());
      };
    },
  );
  return () => stops.forEach((stop) => stop());
}

// Keep the entrance a one-off, even when scrolling back up the page.
export function observeBerries(art: HTMLElement) {
  if (!("IntersectionObserver" in window)) return;
  let inView = false;
  function sync() {
    const active = inView && !document.hidden;
    if (active) art.setAttribute("data-seen", "");
    art.toggleAttribute("data-active", active);
  }
  const observer = new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.25;
      sync();
    },
    { threshold: [0, 0.25] },
  );
  observer.observe(art);
  document.addEventListener("visibilitychange", sync);
  return () => {
    observer.disconnect();
    document.removeEventListener("visibilitychange", sync);
  };
}
