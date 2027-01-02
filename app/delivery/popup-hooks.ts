// 아래에서 올라오는 창이 함께 쓰는 동작
import { useEffect, type RefObject } from "react";

// 휴대폰에서 창(<dialog>)의 칸에 적기 시작하면 창을 화면 전체로 키워요. 버튼이 입력칸
// 바로 아래에 와서, 글자판 위치를 브라우저가 틀리게 알려 줘도 버튼이 뜨거나 가리지 않아요.
// 모양은 app/globals.css의 dialog[data-typing]이에요. 창을 닫으면 원래대로 돌아와요.
export function useKeyboardFit(box: RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    function fit() {
      const sheet = box.current;
      if (!sheet) return;
      const typing = sheet.hasAttribute("data-typing");
      // 글자판이 화면을 덮는 휴대폰에서는 지금 보이는 만큼만 써요.
      sheet.style.top = typing ? `${view!.offsetTop}px` : "";
      sheet.style.maxHeight = typing ? `${view!.height}px` : "";
      if (typing && sheet.contains(document.activeElement)) {
        document.activeElement?.scrollIntoView({ block: "nearest" });
      }
    }
    function start(event: FocusEvent) {
      const sheet = box.current;
      const field = event.target as HTMLElement;
      if (!sheet?.contains(field) || !field.matches("input, textarea")) return;
      // 마우스로 쓰는 컴퓨터에는 글자판이 안 올라와서 그대로 둬요.
      if (!window.matchMedia("(pointer: coarse)").matches) return;
      sheet.setAttribute("data-typing", "");
      fit();
    }
    // 단추를 눌러 입력칸에서 벗어나도 줄이지 않아요. 줄이면 누르려던 단추가 움직여요.
    function end(event: Event) {
      if (event.target !== box.current) return;
      box.current?.removeAttribute("data-typing");
      fit();
    }
    document.addEventListener("focusin", start);
    document.addEventListener("close", end, true);
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      document.removeEventListener("focusin", start);
      document.removeEventListener("close", end, true);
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
