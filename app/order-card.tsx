"use client";

import { useState } from "react";
import { Art } from "@/app/berry";
import { Icon } from "@/app/icons";
import { orderText, saveEdit, updateItem } from "@/app/order-actions";
import {
  CARD,
  CARD_ACTIONS,
  CARD_BUTTON,
  CARD_CHECK,
  CARD_LINK,
  FIELD,
} from "@/app/ui";
import { type Item } from "@/lib/draft-store";
import { orderLines, problemNote, type Judged } from "@/lib/parse-orders";
import { lookUp, type Lookup } from "@/lib/postcode-store";

// 주문 한 건 = 글 묶음 하나. 누르면 원문이 보여요.
export function OrderCard({
  item,
  result,
  label,
  lookup,
  checkbox,
  onCopy,
  copyDisabled = false,
  onRemove,
  first = false,
  newest,
  sameName = false,
}: {
  item: Item;
  result: Judged;
  label: string;
  lookup?: Lookup;
  checkbox?: React.ReactNode;
  // 전달할 수 있는 주문에만 복사 아이콘을 둬요.
  onCopy?: () => void;
  copyDisabled?: boolean;
  onRemove: () => void;
  // 전달할 목록의 첫 카드는 펼친 채로 시작해요.
  first?: boolean;
  // 가장 최근에 담은 주문. 이것이 바뀌면 직접 펼친 카드도 처음 상태로 접어요.
  newest?: string;
  // 목록에 같은 이름이 또 있으면 "더 크게"에서도 주소를 보여 줘요.
  sameName?: boolean;
}) {
  // 펼친 카드인지, 원문을 보는 중인지
  // 누르기 전(null)이나 그 뒤에 새 주문이 담기면, 첫 카드만 펼쳐 둬요.
  const [toggled, setToggled] = useState<{
    at?: string;
    open: boolean;
  } | null>(null);
  const open = toggled && toggled.at === newest ? toggled.open : first;
  const [showOriginal, setShowOriginal] = useState(false);
  const excluded = result.number === null;
  const doubtful = excluded && !result.sentOnly;
  // 찾은 우편번호는 화면에만 붙여요. 주소를 고치면 다시 찾아요.
  const postcode = lookup?.status === "found" ? lookup.postcode : "";
  const shown = orderText(item, result, postcode);
  // 번호와 이름은 어느 카드든 첫 줄에 크게 보여 줘요. 화면에서만 붙이고,
  // 보내는 글은 그대로예요. "이대로 넣은" 글은 이름 줄이 맞을 때만 붙여요.
  const lines = shown.split("\n");
  const numbered = result.number !== null;
  const nameAt = numbered ? 1 : 0;
  const hasName =
    Boolean(result.order.name) && lines[nameAt]?.trim() === result.order.name;
  const titleLines = hasName ? nameAt + 1 : nameAt;
  const title = lines.slice(0, titleLines).join(" ");
  const rest = lines.slice(titleLines).join("\n");
  const body = title ? `\n${rest}` : rest;
  // 정리된 주문은 주문 기록처럼 평소에 한 줄이고, 누르면 펼쳐져요.
  const row = numbered && !result.asIs && item.editing === undefined;
  const expanded = !row || open;
  // 접었을 때는 시·구까지만 보여서 누구인지 알아보게 해요.
  const area = result.order.address.split(" ").slice(0, 2).join(" ");
  // 펼쳤을 때는 이름과 무게 줄을 빼고 보여 줘요 (둘 다 윗줄에 있어요).
  const details = orderLines({
    ...result.order,
    name: "",
    weight: "",
    postcode: result.order.postcode || postcode,
  }).join("\n");

  return (
    <div
      id={`order-${item.id}`}
      // 긁어서 복사할 때 담는 글 (app/copy-orders.tsx). 고치는 중에는 빼요.
      data-copy={
        item.editing !== undefined
          ? undefined
          : row
            ? orderLines({
                ...result.order,
                postcode: result.order.postcode || postcode,
              }).join("\n")
            : shown
      }
      // 고치는 중인 카드는 어느 것인지 알 수 있게 바탕을 깔아요.
      className={`${doubtful || item.editing !== undefined ? CARD_CHECK : CARD} flex flex-col gap-2 ${row ? "!py-2" : ""}`}
    >
      {/* 확인할 주문은 이유와 "확인 필요"를 한 줄에 둬요. */}
      {doubtful ? (
        <div className="flex items-start justify-between gap-2">
          <p className="flex items-center gap-2 text-small text-error">
            <Art
              name="face-tilt"
              width={32}
              height={32}
              className="berry-tilt"
            />
            {problemNote(result.problems)}
          </p>
          <span className="shrink-0 rounded-full border border-error/40 bg-background px-3 py-0.5 text-badge font-semibold text-error">
            확인 필요
          </span>
        </div>
      ) : excluded ? (
        <p className="text-small text-sub">방금 보낸 주문이라 뺐어요.</p>
      ) : null}

      {row ? (
        <>
          <div className="flex gap-3 [&>label]:self-center">
            {checkbox}
            <button
              type="button"
              aria-expanded={open}
              onClick={() => {
                setToggled({ at: newest, open: !open });
                setShowOriginal(false);
              }}
              className="flex min-h-11 min-w-0 flex-1 cursor-pointer flex-wrap content-center items-baseline gap-x-3 text-left leading-relaxed"
            >
              <span className="shrink-0 text-strong font-bold">
                {result.order.name}
              </span>
              {/* "더 크게"에서는 잘리는 주소를 숨기고, 이름이 겹칠 때만 아랫줄에 둬요. */}
              <span
                className={`min-w-0 flex-1 truncate text-small text-sub ${sameName && !open ? "larger:order-last larger:basis-full" : "larger:invisible"}`}
              >
                {open ? "" : area}
              </span>
              {sameName && !open && (
                <span className="hidden flex-1 larger:block" />
              )}
              <span className="shrink-0">{result.order.weight}</span>
            </button>
            {onCopy && (
              <button
                type="button"
                onClick={onCopy}
                disabled={copyDisabled}
                aria-label={`${label} 복사`}
                className="-mr-2 flex size-11 shrink-0 cursor-pointer items-center justify-center self-center rounded-lg text-sub disabled:cursor-default disabled:text-disabled-text"
              >
                <Icon name="copy" className="size-5" />
              </button>
            )}
          </div>
          {open && (
            <p className="whitespace-pre-wrap break-words leading-relaxed">
              {details}
            </p>
          )}
        </>
      ) : item.editing === undefined ? (
        <div className="flex gap-2">
          {checkbox && <span className="mr-1 flex">{checkbox}</span>}
          <button
            type="button"
            onClick={() => setShowOriginal(!showOriginal)}
            aria-expanded={showOriginal}
            className="flex-1 whitespace-pre-wrap break-words text-left leading-snug"
          >
            {title && <span className="text-strong font-bold">{title}</span>}
            {body}
          </button>
          {onCopy && (
            <button
              type="button"
              onClick={onCopy}
              disabled={copyDisabled}
              aria-label={`${label} 복사`}
              className="-mr-2 -mt-2 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-sub disabled:cursor-default disabled:text-disabled-text"
            >
              <Icon name="copy" className="size-5" />
            </button>
          )}
        </div>
      ) : (
        <textarea
          value={item.editing}
          onChange={(event) => {
            const value = event.target.value;
            updateItem(item.id, (old) => ({ ...old, editing: value }));
          }}
          aria-label={`${label} 수정하는 글`}
          rows={Math.max(5, item.editing.split("\n").length + 1)}
          spellCheck={false}
          autoComplete="off"
          className={FIELD}
        />
      )}

      {(lookup?.status === "none" || lookup?.status === "multiple") && (
        <p role="status" className="text-small text-sub">
          우편번호를 찾지 못했어요.
        </p>
      )}
      {lookup?.status === "error" && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-line-strong p-3">
          <p role="alert" className="text-small text-error">
            우편번호를 찾지 못했어요.
          </p>
          <button
            type="button"
            onClick={() => lookUp(result.order.address, true)}
            aria-label={`${label} 우편번호 다시 찾기`}
            className={`${CARD_BUTTON} shrink-0`}
          >
            다시 찾기
          </button>
        </div>
      )}

      {expanded && showOriginal && (
        <div className="border-t border-line-strong pt-2">
          <p className="text-small font-bold">원문</p>
          <p className="whitespace-pre-wrap text-small">
            {item.original ||
              (item.fromHistory
                ? "지난 주문에서 가져왔어요."
                : "원문이 남아 있지 않아요.")}
          </p>
        </div>
      )}

      {/* 지운 주문은 "실행 취소"로 되돌릴 수 있어서 묻지 않아요. */}
      {expanded && (
        <div className={`${CARD_ACTIONS} ${row ? "!mb-0" : ""}`}>
          {item.editing !== undefined ? (
            <>
              <button
                type="button"
                onClick={() =>
                  updateItem(item.id, (old) => ({ ...old, editing: undefined }))
                }
                className={CARD_BUTTON}
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => saveEdit(item.id)}
                disabled={!item.editing.trim()}
                className={`${CARD_BUTTON} font-bold text-primary`}
              >
                수정 완료
              </button>
            </>
          ) : (
            <>
              {row && (
                <button
                  type="button"
                  onClick={() => setShowOriginal(!showOriginal)}
                  aria-expanded={showOriginal}
                  aria-label={`${label} 원문`}
                  className={CARD_LINK}
                >
                  원문
                </button>
              )}
              {excluded && (
                <button
                  type="button"
                  onClick={() =>
                    updateItem(item.id, (old) => ({
                      ...old,
                      accepted: {
                        duplicate: result.duplicate,
                        unit: result.noUnit,
                      },
                    }))
                  }
                  aria-label={`${label} ${doubtful ? "이대로" : "다시"} 넣기`}
                  className={CARD_BUTTON}
                >
                  {doubtful ? "이대로 넣기" : "다시 넣기"}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  updateItem(item.id, (old) => ({
                    ...old,
                    // 화면에 보이는 글을 그대로 고치게 해요.
                    editing:
                      result.number !== null && !result.asIs
                        ? orderLines(result.order).join("\n")
                        : old.current,
                  }))
                }
                aria-label={`${label} 수정`}
                className={CARD_LINK}
              >
                수정
              </button>
              <button
                type="button"
                onClick={onRemove}
                aria-label={`${label} 삭제`}
                className={CARD_LINK}
              >
                삭제
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
