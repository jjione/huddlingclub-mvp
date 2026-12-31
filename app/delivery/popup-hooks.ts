// 아래에서 올라오는 창이 함께 쓰는 동작
import { useEffect, type RefObject } from "react";

// 글자판이 올라오면 창을 그 위로 올려, 적는 칸과 버튼이 가리지 않게 해요.
export function useKeyboardFit(box: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    function fit() {
      const sheet = box.current;
      if (!sheet) return;
      const hidden = window.innerHeight - view!.height - view!.offsetTop;
      const keyboard = hidden > 80;
      sheet.style.marginBottom = keyboard ? `${hidden}px` : "";
      sheet.style.maxHeight = keyboard ? `${view!.height - 8}px` : "";
      if (keyboard && sheet.contains(document.activeElement)) {
        document.activeElement?.scrollIntoView({ block: "nearest" });
      }
    }
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
    };
  }, [box]);
}

// 창이 떠 있는 동안 뒤의 화면은 움직이지 않게 해요.
export function useScrollLock(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, [on]);
}
