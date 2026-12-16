"use client";

import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { getSentHistory, saveSentOrders } from "@/app/actions";
import { CopyBar, OrderCheckbox, useSelection } from "@/app/copy-bar";
import { PastOrders } from "@/app/past-orders";
import { ReloadIcon } from "@/app/reload-icon";
import { SendConfirm } from "@/app/send-confirm";
import { SessionHint } from "@/app/session-hint";
import { Toast } from "@/app/toast";
import {
  CARD,
  CARD_ACTIONS,
  CARD_BUTTON,
  CARD_CHECK,
  ERROR_BOX,
  FIELD,
  PRIMARY,
  TEXT_BUTTON,
} from "@/app/ui";
import {
  clearDraft,
  getDraft,
  getSaveFailed,
  subscribe,
  updateDraft,
  type Item,
  type Pending,
} from "@/lib/draft-store";
import {
  analyze,
  formatHeader,
  formatOrder,
  hasUnit,
  judgeOrders,
  orderKey,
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
import { deliver } from "@/lib/send";
import { findSent, type SentHistory } from "@/lib/sent-history";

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
        sentKey: item.sentKey,
        fromHistory: item.fromHistory,
      }));
    }),
  }));
}

// 우편번호를 찾아야 하는 주소. 적혀 있으면 찾지 않아요 (D8).
function postcodeNeeded({ number, order }: Judged) {
  return number !== null && !order.postcode ? order.address : "";
}

// 저장에 성공하면 보낸 주문을 화면과 휴대폰에서 지워요.
// 남은 주문 중 보낸 것과 같은 것은 표시해서 저절로 들어가지 않게 해요.
function finishSending(pending: Pending) {
  const sentIds = new Set(pending.orders.map((order) => order.id));
  const sentKeys = new Set(pending.orders.map(orderKey));
  updateDraft((previous) => ({
    text: previous.text,
    items: previous.items
      .filter((item) => !sentIds.has(item.id))
      .map((item) => {
        const key = orderKey(analyze(item.current).order);
        return key && sentKeys.has(key) ? { ...item, sentKey: key } : item;
      }),
  }));
}

// 붙여넣은 글은 이 휴대폰 안에만 있어요.
// 밖으로 나가는 것은 우편번호를 찾을 때의 주소와, 보내기를 눌렀을 때뿐이에요.
export function PasteBoard() {
  // 서버에서는 휴대폰에 저장한 내용을 알 수 없어서 null이에요.
  const draft = useSyncExternalStore(subscribe, getDraft, () => null);
  const saveFailed = useSyncExternalStore(subscribe, getSaveFailed, () => false);
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const clearNotice = useCallback(() => setNotice(""), []);
  const lookups = useSyncExternalStore(
    subscribeLookups,
    getLookups,
    () => NO_LOOKUPS,
  );

  // 지난 기록과의 비교. 목록이 바뀌거나 화면에 돌아오면 다시 불러와요.
  // 보낸 기록을 저장하지 못한 까닭
  const [failure, setFailure] = useState<{
    login: boolean;
    again: boolean;
  } | null>(null);
  const [round, setRound] = useState(0);
  const [check, setCheck] = useState<{
    key: string;
    failed: boolean;
    history: SentHistory | null;
  }>({ key: "", failed: false, history: null });
  const ids = (draft?.items ?? []).map((item) => item.id).join();
  const checkKey = ids && `${round}:${ids}`;

  useEffect(() => {
    if (!checkKey) return;
    let stale = false;
    getSentHistory()
      .catch(() => null)
      .then((history) => {
        if (stale) return;
        // 실패해도 앞서 불러온 기록은 남겨서, 빠진 주문이 다시 들어가지 않게 해요.
        setCheck((previous) => ({
          key: checkKey,
          failed: !history,
          history: history ?? previous.history,
        }));
      });
    return () => {
      stale = true;
    };
  }, [checkKey]);

  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === "visible") setRound((old) => old + 1);
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const checking = checkKey !== "" && check.key !== checkKey;
  const checkFailed = !checking && check.failed;

  const { history } = check;
  const judged = judgeOrders(
    (draft?.items ?? []).map((item) => {
      const { order } = analyze(item.current);
      const lookup = lookups[order.address];
      return {
        text: item.current,
        accepted: item.accepted,
        sentKey: item.sentKey,
        // 지난 주문에서 직접 골라 담은 것은 다시 묻지 않아요 (D16).
        sentOn:
          history && !item.fromHistory
            ? findSent(history, item.original, orderKey(order))
            : undefined,
        // 우편번호를 찾을 때 함께 알게 된 공동주택 여부를 써요.
        noUnit:
          !order.postcode &&
          (lookup?.status === "found" || lookup?.status === "multiple") &&
          lookup.apartment &&
          !hasUnit(order.address),
      };
    }),
  );
  // 전달 문자에 들어간 주문만 찾아요. 주소는 줄바꿈이 없어서 이렇게 묶어요.
  const addresses = judged.map(postcodeNeeded).filter(Boolean).join("\n");

  // 복사하려고 체크한 주문
  const selection = useSelection(
    (draft?.items ?? [])
      .filter((_, index) => judged[index].number !== null)
      .map((item) => item.id),
  );

  useEffect(() => {
    for (const address of addresses.split("\n").filter(Boolean)) {
      lookUp(address);
    }
  }, [addresses]);

  // 저장하지 못한 보낸 기록이 있으면 화면이 열릴 때 다시 저장해요.
  // 여러 번 저장해도 같은 기록은 한 번만 남아요.
  const loaded = Boolean(draft);
  useEffect(() => {
    if (!loaded) return;
    const timer = setTimeout(() => {
      const batch = getDraft().pending;
      if (batch?.confirmed) confirmSent(batch);
    }, 0);
    return () => clearTimeout(timer);
    // 처음 열릴 때 한 번만 해요.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  if (!draft) return <p className="text-center text-small text-sub">확인 중 · · ·🫐</p>;

  const { text, items, pending } = draft;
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
      ...previous,
      text: "",
      items: [...previous.items, ...added],
    }));
    setConfirming(false);
    setNotice("");
  }

  // 원문은 비워 둬요. 붙여넣은 글이 아니라서 저장할 원문이 없어요.
  function addFromHistory(current: string) {
    const id = crypto.randomUUID();
    updateDraft((previous) => ({
      ...previous,
      items: [
        ...previous.items,
        { id, original: "", current, fromHistory: true },
      ],
    }));
    setConfirming(false);
    setNotice("");
    // 화면이 바뀐 뒤에, 담은 주문이 보이는 곳으로 옮겨요.
    setTimeout(() => {
      document
        .getElementById(`order-${id}`)
        ?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 100);
  }

  // again: "다시 저장"을 눌러서 한 번 더 하는 경우
  async function save(batch: Pending, again: boolean) {
    let result: { ok: boolean; login?: boolean } = { ok: false };
    try {
      result = await saveSentOrders(batch.batchId, batch.sentAt, batch.orders);
    } catch {
      // 인터넷이 끊긴 경우 등
    }
    if (!result.ok) {
      setFailure({ login: Boolean(result.login), again });
      return;
    }
    setFailure(null);
    finishSending(batch);
    setRound((old) => old + 1);
    setNotice(`${batch.orders.length}건을 기록에 저장했어요.`);
  }

  // 체크한 주문만 번호를 새로 붙여요.
  function copyBodies() {
    return ready
      .filter(({ item }) => selection.has(item.id))
      .map(({ item, result }, index) => {
        const lookup = lookups[postcodeNeeded(result)];
        const found = lookup?.status === "found" ? lookup.postcode : "";
        return orderText(item, { ...result, number: index + 1 }, found);
      });
  }

  async function send() {
    const now = new Date();
    // 누른 순간의 화면을 그대로 보내고 저장해요.
    const chosen = ready.map(({ item, result }) => {
      const lookup = lookups[postcodeNeeded(result)];
      const found = lookup?.status === "found" ? lookup.postcode : "";
      return {
        text: orderText(item, result, found),
        record: {
          ...result.order,
          postcode: result.order.postcode || found,
          id: item.id,
          original: item.original,
        },
      };
    });
    const message = [
      formatHeader(chosen.length, now),
      ...chosen.map((order) => order.text),
    ].join("\n\n");

    setSending(true);
    setNotice("");
    setError("");
    const delivery = await deliver(message);
    if (delivery === "canceled") {
      
    } else if (delivery === "failed") {
      setError("보내지 못했어요. 잠시 후 다시 시도해 주세요.");
    } else {
      // 공유창을 닫아도 "성공"이라고 알려 주는 휴대폰이 있어서,
      // 보냈는지 답하기 전에는 저장하지도 지우지도 않아요.
      updateDraft((previous) => ({
        ...previous,
        pending: {
          batchId: crypto.randomUUID(),
          sentAt: now.toISOString(),
          copied: delivery === "copied",
          orders: chosen.map((order) => order.record),
        },
      }));
    }
    setSending(false);
  }

  // "보냈어요"를 눌렀거나, 저장을 다시 할 때
  async function confirmSent(batch: Pending, again = false) {
    const confirmed = { ...batch, confirmed: true };
    updateDraft((previous) => ({ ...previous, pending: confirmed }));
    setSending(true);
    await save(confirmed, again);
    setSending(false);
  }

  function notSent() {
    updateDraft((previous) => ({ ...previous, pending: undefined }));
    
  }

  function clearAll() {
    clearDraft();
    setConfirming(false);
  }

  // "모두 삭제"는 "전체 선택" 옆에 작은 글자로 둬요. 복사·보내기와 떨어뜨려요.
  const clearButton = !confirming && (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className={`${TEXT_BUTTON} shrink-0 text-small text-sub`}
    >
      모두 삭제
    </button>
  );
  const clearConfirm = confirming && (
    <div className="flex items-center gap-2">
      <p className="flex-1">
        모두 삭제할까요?
        {pending && " 저장 안 된 기록도 없어져요."}
      </p>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className={`${TEXT_BUTTON} font-normal`}
      >
        취소
      </button>
      <button
        type="button"
        onClick={clearAll}
        className={`${TEXT_BUTTON} text-error`}
      >
        삭제
      </button>
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      {doubtful.length > 0 && (
        <a
          href="#doubtful"
          role="status"
          className="rounded-lg bg-error-bg p-3 font-bold text-error"
        >
          확인이 필요한 주문이 {doubtful.length}건 있어요.
        </a>
      )}

      <textarea
        value={text}
        onChange={(event) => {
          const value = event.target.value;
          updateDraft((previous) => ({ ...previous, text: value }));
        }}
        aria-label="받은 주문 문자"
        placeholder="주문 문자를 붙여넣어 주세요. 여러 건이면 한 줄씩 띄워주세요."
        rows={5}
        spellCheck={false}
        autoComplete="off"
        className={`${FIELD} placeholder:text-sub`}
      />
      <button
        type="button"
        onClick={add}
        disabled={!text.trim()}
        className={PRIMARY}
      >
        추가하기
      </button>
      <PastOrders
        added={judged.map(({ order }) => order)}
        onPick={addFromHistory}
      />

      {saveFailed && (
        <div role="alert" className={ERROR_BOX}>
          <p className="text-error">
            저장이 안 돼요. 화면을 닫지 마세요.
          </p>
        </div>
      )}

      {items.length === 0 && text && (
        <div className="flex flex-col items-start gap-2">
          {clearButton}
          {clearConfirm}
        </div>
      )}

      {doubtful.length > 0 && (
        <section
          id="doubtful"
          aria-label="애매한 주문"
          className="flex flex-col gap-3"
        >
          {/* 전달 문자가 없으면 "전체 선택" 줄이 없어서 여기에 둬요. */}
          {ready.length === 0 && (
            <div className="flex justify-end">{clearButton}</div>
          )}
          {ready.length === 0 && clearConfirm}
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
          <h2 className="mt-2 text-strong font-bold">
            {formatHeader(ready.length, new Date())}
          </h2>
          <CopyBar
            total={ready.length}
            count={selection.selected.length}
            onToggleAll={selection.toggleAll}
            makeBodies={copyBodies}
            // 보내기처럼, 확인이 끝나기 전에는 복사하지 않아요.
            disabled={editing || searching || checking || checkFailed}
            extra={clearButton}
          />
          {clearConfirm}
          
          {ready.map(({ item, result }) => (
            <OrderCard
              key={item.id}
              item={item}
              result={result}
              label={`${result.number}번 주문`}
              lookup={lookups[postcodeNeeded(result)]}
              checkbox={
                <OrderCheckbox
                  checked={selection.has(item.id)}
                  onChange={() => selection.toggle(item.id)}
                  label={`${result.number}번 주문 선택`}
                />
              }
            />
          ))}
        </section>
      )}

      {items.length > 0 && (
        <div className="flex flex-col gap-2">
          {text.trim() && (
            <p className="text-error">
              입력한 내용을 추가해 주세요.
            </p>
          )}
          {editing && (
            <p className="text-error">
              수정을 먼저 끝내 주세요.
            </p>
          )}
          
          {checkFailed && (
            <div className={ERROR_BOX}>
              <p role="alert" className="text-error">
                지난 기록을 확인하지 못했어요. 잠시 후 다시 시도해 주세요.
              </p>
              <button
                type="button"
                onClick={() => setRound((old) => old + 1)}
                className={`${TEXT_BUTTON} self-start`}
              >
                다시 확인
              </button>
              <SessionHint href="/" />
            </div>
          )}
          
          <button
            type="button"
            onClick={send}
            disabled={
              ready.length === 0 ||
              editing ||
              searching ||
              checking ||
              checkFailed ||
              sending ||
              Boolean(pending)
            }
            // 글상자에 글이 남아 있으면 "추가하기"가 핵심 버튼이에요.
            className={text.trim() ? TEXT_BUTTON : PRIMARY}
          >
            {sending
              ? "보내는 중…"
              : searching || checking
                ? "확인 중 · · ·🫐"
                : `${ready.length}건 보내기${excluded}`}
          </button>
        </div>
      )}

      {pending && !pending.confirmed && (
        <SendConfirm
          names={pending.orders.map((order) => order.name)}
          copied={pending.copied}
          onSent={() => confirmSent(pending)}
          onNotSent={notSent}
        />
      )}

      {pending?.confirmed && failure && (
        <div role="alert" className={ERROR_BOX}>
          {/* 할 일 하나만 알려 줘요. */}
          <p className="text-error">
            {failure.login
              ? "다시 로그인해 주세요."
              : failure.again
                ? "아직 저장이 안 돼요."
                : "인터넷을 확인해 주세요."}
          </p>
          {failure.login ? (
            // 로그인하고 돌아오면 저장을 다시 해요.
            <a
              href="/login"
              className="flex min-h-11 items-center self-start font-semibold"
            >
              로그인
            </a>
          ) : (
            <button
              type="button"
              disabled={sending}
              onClick={() => confirmSent(pending, true)}
              className={`${TEXT_BUTTON} flex items-center gap-2 self-start`}
            >
              <ReloadIcon />
              {sending ? "저장 중…" : "다시 저장"}
            </button>
          )}
        </div>
      )}

      {error && (
        <div role="alert" className={ERROR_BOX}>
          <p className="text-error">{error}</p>
        </div>
      )}
      <Toast message={notice} onDone={clearNotice} />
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

// 전달 문자에 들어갈 한 건의 글.
// 정상은 정해진 형식으로, "이대로 넣은" 글은 손대지 않고 번호만 붙여요.
function orderText(item: Item, result: Judged, postcode: string) {
  if (result.number === null) return item.current;
  return result.asIs
    ? `${result.number}.\n${withPostcode(item.current, result.order.address, postcode)}`
    : formatOrder(
        { ...result.order, postcode: result.order.postcode || postcode },
        result.number,
      );
}

// 주문 한 건 = 글 묶음 하나. 누르면 원문이 보여요.
function OrderCard({
  item,
  result,
  label,
  lookup,
  checkbox,
}: {
  item: Item;
  result: Judged;
  label: string;
  lookup?: Lookup;
  checkbox?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const doubtful = result.number === null;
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

  return (
    <div
      id={`order-${item.id}`}
      className={`${doubtful ? CARD_CHECK : CARD} flex flex-col gap-2`}
    >
      {/* 확인할 주문은 이유와 "확인 필요"를 한 줄에 둬요. */}
      {doubtful ? (
        <div className="flex items-start justify-between gap-2">
          <p className="text-small text-error">{result.problems.join(" ")}</p>
          <span className="shrink-0 rounded-md bg-error-bg px-2 py-0.5 text-badge font-semibold text-error">
            확인 필요
          </span>
        </div>
      ) : (
        result.problems.length > 0 && (
          <p className="text-small text-sub">
            {/* 넣은 뒤에는 "입력해 주세요"라는 말을 다시 하지 않아요. */}
            {["이대로 넣었어요.", ...result.problems.filter(
              (problem) => !problem.endsWith("입력해 주세요."),
            )].join(" ")}
          </p>
        )
      )}

      {item.editing === undefined ? (
        <div className="flex gap-3">
          {checkbox}
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className="flex-1 whitespace-pre-wrap break-words text-left leading-relaxed"
          >
            {title && <span className="text-strong font-bold">{title}</span>}
            {body}
          </button>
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
          className={`${FIELD} bg-background`}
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

      {open && (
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

      <div className={CARD_ACTIONS}>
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
              className={CARD_BUTTON}
            >
              수정 완료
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
                    accepted: {
                      duplicate: result.duplicate,
                      past: result.past,
                      unit: result.noUnit,
                    },
                  }))
                }
                aria-label={`${label} 이대로 넣기`}
                className={CARD_BUTTON}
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
                className={CARD_BUTTON}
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
              aria-label={`${label} 수정`}
              className={CARD_BUTTON}
            >
              수정
            </button>
            <button
              type="button"
              onClick={() => removeItem(item.id)}
              aria-label={`${label} 삭제`}
              className={CARD_BUTTON}
            >
              삭제
            </button>
          </>
        )}
      </div>
    </div>
  );
}
