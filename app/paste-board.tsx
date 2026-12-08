"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  clearDraft,
  getDraft,
  getSaveFailed,
  subscribe,
  updateDraft,
  type Item,
} from "@/lib/draft-store";
import {
  formatHeader,
  formatOrder,
  judgeOrders,
  orderLines,
  splitBlocks,
  toOrderText,
  type Judged,
} from "@/lib/parse-orders";
import {
  getLookups,
  lookUp,
  NO_LOOKUPS,
  subscribeLookups,
  type Lookup,
} from "@/lib/postcode-store";

const BUTTON = "rounded border border-gray-400 px-3 py-1";
const PRIMARY =
  "rounded bg-foreground p-2 text-background disabled:opacity-50";

function updateItem(id: string, change: (item: Item) => Item) {
  updateDraft((previous) => ({
    ...previous,
    items: previous.items.map((item) =>
      item.id === id ? change(item) : item,
    ),
  }));
}

function removeItem(id: string) {
  updateDraft((previous) => ({
    ...previous,
    items: previous.items.filter((item) => item.id !== id),
  }));
}

// 고친 글을 다시 읽어요. 빈 줄로 나눠 적으면 주문도 나뉘어요.
function saveEdit(id: string) {
  updateDraft((previous) => ({
    ...previous,
    items: previous.items.flatMap((item) => {
      if (item.id !== id) return [item];
      return splitBlocks(item.editing ?? "").map((block, index) => ({
        id: index === 0 ? item.id : crypto.randomUUID(),
        original: item.original,
        current: toOrderText(block),
      }));
    }),
  }));
}

// 우편번호를 찾아야 하는 주소. 적혀 있으면 찾지 않아요 (D8).
function postcodeNeeded({ number, order }: Judged) {
  return number !== null && !order.postcode ? order.address : "";
}

// 붙여넣은 글은 이 휴대폰 안에만 있어요.
// 밖으로 나가는 것은 우편번호를 찾을 때의 주소뿐이에요.
export function PasteBoard() {
  // 서버에서는 휴대폰에 저장한 내용을 알 수 없어서 null이에요.
  const draft = useSyncExternalStore(subscribe, getDraft, () => null);
  const saveFailed = useSyncExternalStore(subscribe, getSaveFailed, () => false);
  const [confirming, setConfirming] = useState(false);
  // 보내기를 눌렀을 때의 목록. 목록이 바뀌면 안내를 지워요.
  const [pressedFor, setPressedFor] = useState<Item[] | null>(null);
  const lookups = useSyncExternalStore(
    subscribeLookups,
    getLookups,
    () => NO_LOOKUPS,
  );

  const judged = judgeOrders(
    (draft?.items ?? []).map((item) => ({
      text: item.current,
      accepted: item.accepted,
    })),
  );
  // 전달 문자에 들어간 주문만 찾아요. 주소는 줄바꿈이 없어서 이렇게 묶어요.
  const addresses = judged.map(postcodeNeeded).filter(Boolean).join("\n");

  useEffect(() => {
    for (const address of addresses.split("\n").filter(Boolean)) {
      lookUp(address);
    }
  }, [addresses]);

  if (!draft) return <p>불러오는 중…</p>;

  const { text, items } = draft;
  const rows = items.map((item, index) => ({ item, result: judged[index] }));
  const ready = rows.filter(({ result }) => result.number !== null);
  const doubtful = rows.filter(({ result }) => result.number === null);
  const editing = items.some((item) => item.editing !== undefined);
  const searching = addresses
    .split("\n")
    .some(
      (address) =>
        address && (lookups[address]?.status ?? "loading") === "loading",
    );
  const excluded = doubtful.length > 0 ? ` (${doubtful.length}건 제외)` : "";

  function add() {
    const added = splitBlocks(text).map((block) => ({
      id: crypto.randomUUID(),
      original: block,
      current: toOrderText(block),
    }));
    updateDraft((previous) => ({
      text: "",
      items: [...previous.items, ...added],
    }));
    setConfirming(false);
  }

  function clearAll() {
    clearDraft();
    setConfirming(false);
  }

  return (
    <div className="flex flex-col gap-4">
      {doubtful.length > 0 && (
        <a
          href="#doubtful"
          role="status"
          className="rounded border border-red-600 p-2 font-bold text-red-600"
        >
          애매한 주문 {doubtful.length}건 (전달 문자에 안 들어갔어요)
        </a>
      )}

      <textarea
        value={text}
        onChange={(event) => {
          const value = event.target.value;
          updateDraft((previous) => ({ ...previous, text: value }));
        }}
        aria-label="받은 주문 문자"
        placeholder="받은 주문 문자를 붙여넣고 추가하기를 누르세요. 여러 건이면 주문 사이를 한 줄 띄워 주세요."
        rows={6}
        spellCheck={false}
        autoComplete="off"
        className="rounded border border-gray-400 p-2"
      />
      <button
        type="button"
        onClick={add}
        disabled={!text.trim()}
        className={PRIMARY}
      >
        추가하기
      </button>

      {saveFailed && (
        <p role="alert" className="text-red-600">
          임시 저장을 못 했어요. 화면을 닫으면 내용이 사라질 수 있어요.
        </p>
      )}

      {doubtful.length > 0 && (
        <section
          id="doubtful"
          aria-label="애매한 주문"
          className="flex flex-col gap-3"
        >
          <h2 className="font-bold">확인할 주문 {doubtful.length}건</h2>
          {doubtful.map(({ item, result }, index) => (
            <OrderCard
              key={item.id}
              item={item}
              result={result}
              label={`애매한 주문 ${index + 1}번`}
            />
          ))}
        </section>
      )}

      {ready.length > 0 && (
        <section aria-label="전달 문자" className="flex flex-col gap-3">
          <h2 className="font-bold">
            {formatHeader(ready.length, new Date())}
          </h2>
          {ready.map(({ item, result }) => (
            <OrderCard
              key={item.id}
              item={item}
              result={result}
              label={`${result.number}번 주문`}
              lookup={lookups[postcodeNeeded(result)]}
            />
          ))}
        </section>
      )}

      {items.length > 0 && (
        <div className="flex flex-col gap-2">
          {text.trim() && (
            <p className="text-red-600">
              글상자에 아직 추가하지 않은 글이 있어요.
            </p>
          )}
          {editing && (
            <p className="text-red-600">
              고치는 중인 주문이 있어요. 고치기를 마쳐 주세요.
            </p>
          )}
          {searching && <p>우편번호를 찾는 중이에요.</p>}
          <button
            type="button"
            onClick={() => setPressedFor(items)}
            disabled={ready.length === 0 || editing || searching}
            className={PRIMARY}
          >
            {`${ready.length}건 보내기${excluded}`}
          </button>
          {pressedFor === items && (
            <p role="status">
              보내기는 아직 준비 중이에요. 아무것도 전달하지 않았어요.
            </p>
          )}
        </div>
      )}

      {(items.length > 0 || text) &&
        (confirming ? (
          <div className="flex items-center gap-2">
            <p className="flex-1">정말 모두 지울까요?</p>
            <button type="button" onClick={clearAll} className={BUTTON}>
              지우기
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className={BUTTON}
            >
              취소
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className={`${BUTTON} self-start`}
          >
            모두 비우기
          </button>
        ))}
    </div>
  );
}

// "이대로 넣은" 글은 주소 앞에만 우편번호를 붙이고, 못 찾으면 한 줄 더해요.
function withPostcode(text: string, address: string, postcode: string) {
  if (!postcode) return text;
  return text.includes(address)
    ? text.replace(address, () => `(${postcode}) ${address}`)
    : `${text}\n우편번호 ${postcode}`;
}

// 주문 한 건 = 글 묶음 하나. 누르면 원문이 보여요.
function OrderCard({
  item,
  result,
  label,
  lookup,
}: {
  item: Item;
  result: Judged;
  label: string;
  lookup?: Lookup;
}) {
  const [open, setOpen] = useState(false);
  const doubtful = result.number === null;
  // 정상은 정해진 형식으로, "이대로 넣은" 글은 손대지 않고 번호만 붙여요.
  // 찾은 우편번호는 화면에만 붙여요. 주소를 고치면 다시 찾아요.
  const postcode = lookup?.status === "found" ? lookup.postcode : "";
  const shown =
    result.number === null
      ? item.current
      : result.asIs
        ? `${result.number}.\n${withPostcode(item.current, result.order.address, postcode)}`
        : formatOrder(
            { ...result.order, postcode: result.order.postcode || postcode },
            result.number,
          );

  return (
    <div
      className={`flex flex-col gap-2 rounded border p-2 ${
        doubtful ? "border-dashed border-red-600" : "border-gray-400"
      }`}
    >
      {result.problems.length > 0 && (
        <p className={doubtful ? "text-red-600" : "text-sm text-gray-500"}>
          {!doubtful && "이대로 넣었어요: "}
          {result.problems.join(" · ")}
        </p>
      )}

      {item.editing === undefined ? (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="whitespace-pre-wrap text-left"
        >
          {shown}
        </button>
      ) : (
        <textarea
          value={item.editing}
          onChange={(event) => {
            const value = event.target.value;
            updateItem(item.id, (old) => ({ ...old, editing: value }));
          }}
          aria-label={`${label} 고치는 글`}
          rows={Math.max(5, item.editing.split("\n").length + 1)}
          spellCheck={false}
          autoComplete="off"
          className="rounded border border-gray-400 p-2"
        />
      )}

      {lookup?.status === "loading" && (
        <p className="text-sm text-gray-500">우편번호 찾는 중…</p>
      )}
      {(lookup?.status === "none" || lookup?.status === "multiple") && (
        <p role="status" className="text-sm text-amber-700">
          {lookup.status === "none"
            ? "우편번호를 못 찾았어요."
            : "우편번호가 여러 개라 비워 뒀어요."}{" "}
          그대로 보낼 수 있어요.
        </p>
      )}
      {lookup?.status === "error" && (
        <div className="flex items-center justify-between gap-2">
          <p role="alert" className="text-sm text-amber-700">
            우편번호 검색에 실패했어요. 없이도 보낼 수 있어요.
          </p>
          <button
            type="button"
            onClick={() => lookUp(result.order.address, true)}
            aria-label={`${label} 우편번호 다시 찾기`}
            className={`${BUTTON} shrink-0 text-sm`}
          >
            다시 찾기
          </button>
        </div>
      )}

      {open && (
        <div className="rounded bg-gray-500/10 p-2">
          <p className="text-sm font-bold">원문</p>
          <p className="whitespace-pre-wrap text-sm">
            {item.original || "원문이 남아 있지 않아요."}
          </p>
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        {item.editing !== undefined ? (
          <>
            <button
              type="button"
              onClick={() =>
                updateItem(item.id, (old) => ({ ...old, editing: undefined }))
              }
              className={BUTTON}
            >
              취소
            </button>
            <button
              type="button"
              onClick={() => saveEdit(item.id)}
              disabled={!item.editing.trim()}
              className={`${BUTTON} disabled:opacity-50`}
            >
              고치기 완료
            </button>
          </>
        ) : (
          <>
            {doubtful && (
              <button
                type="button"
                onClick={() =>
                  updateItem(item.id, (old) => ({
                    ...old,
                    accepted: { duplicate: result.duplicate },
                  }))
                }
                aria-label={`${label} 이대로 넣기`}
                className={BUTTON}
              >
                이대로 넣기
              </button>
            )}
            {!doubtful && result.problems.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  updateItem(item.id, (old) => ({
                    ...old,
                    accepted: undefined,
                  }))
                }
                aria-label={`${label} 넣기 취소`}
                className={BUTTON}
              >
                넣기 취소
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
              aria-label={`${label} 고치기`}
              className={BUTTON}
            >
              고치기
            </button>
            <button
              type="button"
              onClick={() => removeItem(item.id)}
              aria-label={`${label} 빼기`}
              className={BUTTON}
            >
              빼기
            </button>
          </>
        )}
      </div>
    </div>
  );
}
