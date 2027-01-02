"use client";

import { useEffect } from "react";

// 손가락이나 마우스로 여러 카드를 긁어 복사하면, "택배 총 N건"이나 버튼 글은 빼고
// 고른 카드의 주문 양식만 담아요. 카드 한 장 안에서 긁은 것은 그대로 둬요.
export function CopyOrders() {
  useEffect(() => {
    function copy(event: ClipboardEvent) {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed) return;
      if (document.activeElement?.matches("input, textarea")) return;
      const cards = Array.from(
        document.querySelectorAll<HTMLElement>("[data-copy]"),
      ).filter(
        // 숨어 있는 다른 화면의 카드는 빼요.
        (card) =>
          card.getClientRects().length > 0 &&
          selection.containsNode(card, true),
      );
      if (cards.length === 0) return;
      const range = selection.getRangeAt(0);
      if (
        cards.length === 1 &&
        cards[0].contains(range.commonAncestorContainer)
      )
        return;
      event.clipboardData?.setData(
        "text/plain",
        cards.map((card) => card.dataset.copy).join("\n\n"),
      );
      event.preventDefault();
    }
    document.addEventListener("copy", copy);
    return () => document.removeEventListener("copy", copy);
  }, []);

  return null;
}
