"use client";

import { Art, Berries, BerryArt } from "@/app/berry";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FocusEvent,
} from "react";
import { saveSentOrders, getSentToday } from "@/app/actions";
import { OrderCheckbox, useSelection } from "@/app/copy-bar";
import { Icon } from "@/app/icons";
import { PastOrders } from "@/app/past-orders";
import { ReloadIcon } from "@/app/reload-icon";
import { SendConfirm } from "@/app/send-confirm";
import { SendDone } from "@/app/send-done";
import { Toast } from "@/app/toast";
import { ToTop } from "@/app/to-top";
import {
  CARD,
  CARD_ACTIONS,
  CARD_BUTTON,
  CARD_CHECK,
  ERROR_BOX,
  FIELD,
  PRIMARY,
  SOFT,
  TEXT_BUTTON,
  CARD_LINK,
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
  problemNote,
  splitBlocks,
  toOrderText,
  type Judged,
} from "@/lib/parse-orders";
import { orderId } from "@/lib/order-id";
import {
  getLookups,
  lookUp,
  NO_LOOKUPS,
  subscribeLookups,
  type Lookup,
} from "@/lib/postcode-store";
import { amountFor, parseKgPrice } from "@/lib/sale-price";
import { kgLabel, sumWeights } from "@/lib/totals";
import { deliver } from "@/lib/send";

function updateItem(id: string, change: (item: Item) => Item) {
  updateDraft((previous) => ({
    ...previous,
    items: previous.items.map((item) => (item.id === id ? change(item) : item)),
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
        id: index === 0 ? item.id : orderId(),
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
  const saveFailed = useSyncExternalStore(
    subscribe,
    getSaveFailed,
    () => false,
  );
  const [confirming, setConfirming] = useState(false);
  // 주문이 있을 때 "+ 주문 추가하기"를 눌러 입력창을 편 상태
  const [openInput, setOpenInput] = useState(false);
  // 빠지는 주문이 있을 때, "보내기"를 한 번 누른 상태
  const [askingSkip, setAskingSkip] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const [sending, setSending] = useState(false);
  // 저장까지 끝난 건수. 0보다 크면 완료 화면을 보여 줘요.
  const [done, setDone] = useState(0);
  const [error, setError] = useState("");
  const lookups = useSyncExternalStore(
    subscribeLookups,
    getLookups,
    () => NO_LOOKUPS,
  );

  // 오늘 보낸 건수. 작성 중인 주문이 없을 때만 다시 읽어요.
  const [sentToday, setSentToday] = useState(0);
  // 지난 주문을 검색하는 중인지
  const [finding, setFinding] = useState(false);
  const idle = Boolean(draft) && !draft?.items.length && !draft?.text;
  // 보라 테두리로 부르는 건 처음 들어왔을 때만. 다른 곳을 한 번 누르면 평소 선으로 돌아가요.
  const [invite, setInvite] = useState(true);
  useEffect(() => {
    if (!invite) return;
    function leave(event: Event) {
      if (event.target !== input.current) setInvite(false);
    }
    document.addEventListener("pointerdown", leave);
    document.addEventListener("focusin", leave);
    return () => {
      document.removeEventListener("pointerdown", leave);
      document.removeEventListener("focusin", leave);
    };
  }, [invite]);

  useEffect(() => {
    if (!idle) return;
    let stale = false;
    getSentToday()
      .then((count) => !stale && setSentToday(count))
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [idle]);

  // 주문을 추가할 때마다 올라가요. 제목 옆 블루베리가 한 번 뛰어요.
  const [hop, setHop] = useState(0);

  // 보낸 기록을 저장하지 못한 까닭
  const [failure, setFailure] = useState<{
    login: boolean;
    again: boolean;
  } | null>(null);

  // 타자를 치는 중인지. 그동안은 아래에 고정한 "보내기"를 숨겨서 키보드 위를 가리지 않아요.
  const [typing, setTyping] = useState(false);
  const afterTyping = useRef<ReturnType<typeof setTimeout>>(undefined);

  const judged = judgeOrders(
    (draft?.items ?? []).map((item) => {
      const { order } = analyze(item.current);
      const lookup = lookups[order.address];
      return {
        text: item.current,
        accepted: item.accepted,
        sentKey: item.sentKey,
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

  // 골라서 보내려고 체크한 주문
  const selection = useSelection(
    (draft?.items ?? [])
      .filter((_, index) => judged[index].number !== null)
      .map((item) => item.id),
  );

  // 카드의 복사 아이콘을 누른 결과
  const [copyResult, setCopyResult] = useState<"" | "done" | "failed">("");
  const clearCopyResult = useCallback(() => setCopyResult(""), []);
  // 방금 지운 주문. 5초 안에는 "실행 취소"로 되돌려요.
  const [removed, setRemoved] = useState<{ item: Item; index: number } | null>(
    null,
  );
  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(null), 5000);
    return () => clearTimeout(timer);
  }, [removed]);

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

  if (!draft)
    return (
      <p className="text-center text-small text-sub">
        확인 중 <Berries />
      </p>
    );

  const { text, items, pending } = draft;
  const rows = items.map((item, index) => ({ item, result: judged[index] }));
  const ready = rows.filter(({ result }) => result.number !== null);
  const total = sumWeights(ready.map(({ result }) => result.order.weight));
  // 전달 문자에서 빠진 주문. 이미 보낸 것뿐인 주문은 뒤에 두고, 확인 필요로 세지 않아요.
  const doubtful = rows
    .filter(({ result }) => result.number === null)
    // 여기도 최근에 등록한 것이 위에 와요.
    .reverse()
    .sort((a, b) => Number(a.result.sentOnly) - Number(b.result.sentOnly));
  const toCheck = doubtful.filter(({ result }) => !result.sentOnly).length;
  const editing = items.some((item) => item.editing !== undefined);
  const searching = addresses
    .split("\n")
    .some(
      (address) =>
        address && (lookups[address]?.status ?? "loading") === "loading",
    );
  // 고른 주문이 있으면 그것만, 없으면 전달할 수 있는 주문 전부를 보내요 (D32).
  const targets =
    selection.selected.length > 0
      ? ready.filter(({ item }) => selection.has(item.id))
      : ready;

  // 주문을 검토할 때는 입력창을 접어 자리를 넓혀요. 적던 글이 있거나 저장이 안 될 때는 그대로 둬요.
  const collapsed = items.length > 0 && !text && !openInput && !saveFailed;

  function expandInput() {
    setOpenInput(true);
    // 펼쳐진 뒤에 바로 붙여넣을 수 있게 해요.
    setTimeout(() => input.current?.focus(), 50);
  }

  function add() {
    setOpenInput(false);
    setHop((count) => count + 1);
    const added = splitBlocks(text).map((block) => ({
      id: orderId(),
      original: block,
      current: toOrderText(block),
    }));
    updateDraft((previous) => ({
      ...previous,
      text: "",
      items: [...previous.items, ...added],
    }));
    setConfirming(false);
  }

  // 원문은 비워 둬요. 붙여넣은 글이 아니라서 저장할 원문이 없어요.
  function addFromHistory(current: string) {
    const id = orderId();
    setOpenInput(false);
    updateDraft((previous) => ({
      ...previous,
      items: [
        ...previous.items,
        { id, original: "", current, fromHistory: true },
      ],
    }));
    setConfirming(false);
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
    setDone(batch.orders.length);
  }

  function remove(id: string) {
    const index = items.findIndex((item) => item.id === id);
    if (index < 0) return;
    setRemoved({ item: items[index], index });
    removeItem(id);
  }

  function undoRemove() {
    if (!removed) return;
    updateDraft((previous) => ({
      ...previous,
      items: previous.items.toSpliced(removed.index, 0, removed.item),
    }));
    setRemoved(null);
  }

  // 주문 한 건만 전달 문자 모양으로 복사해요. 기록에는 남기지 않아요 (D13, D32).
  async function copyOne(item: Item, result: Judged) {
    const lookup = lookups[postcodeNeeded(result)];
    const found = lookup?.status === "found" ? lookup.postcode : "";
    const message = [
      formatHeader(1, new Date()),
      orderText(item, { ...result, number: 1 }, found),
    ].join("\n\n");
    try {
      await navigator.clipboard.writeText(message);
      setCopyResult("done");
    } catch {
      setCopyResult("failed");
    }
  }

  async function send() {
    setAskingSkip(false);
    const now = new Date();
    // 누른 순간의 화면을 그대로 보내고 저장해요.
    const chosen = targets.map(({ item, result }, index) => {
      const lookup = lookups[postcodeNeeded(result)];
      const found = lookup?.status === "found" ? lookup.postcode : "";
      const { order } = result;
      return {
        text: orderText(item, { ...result, number: index + 1 }, found),
        record: {
          ...order,
          // 이름이 둘 이상인 글을 그대로 넣었으면 적힌 이름을 모두 남겨요.
          name: order.name || analyze(item.current).names.join(", "),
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
  // price: 확인 창에서 적은 1kg 가격. 다시 저장할 때는 이미 계산된 금액을 그대로 써요.
  async function confirmSent(batch: Pending, again = false, price = "") {
    const perKg = parseKgPrice(price);
    const confirmed = {
      ...batch,
      confirmed: true,
      // 무게를 읽을 수 없는 주문은 금액을 정하지 않아요.
      orders: perKg
        ? batch.orders.map((order) => ({
            ...order,
            amount: amountFor(order.weight, perKg),
          }))
        : batch.orders,
    };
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
    setOpenInput(false);
    setRemoved(null);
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
    <div
      role="alertdialog"
      aria-label="모두 삭제 확인"
      className="flex flex-wrap items-center justify-end gap-2"
    >
      <div className="w-full">
        <p>
          {items.length > 0
            ? `작성 중인 주문 ${items.length}건을 모두 삭제할까요?`
            : "입력한 글을 삭제할까요?"}
        </p>
        {ready.length > 0 && doubtful.length > 0 && (
          <p className="text-small text-sub">
            전달할 수 있는 {ready.length}건과 확인이 필요한 {doubtful.length}
            건이 함께 삭제돼요.
          </p>
        )}
        <p className="text-small text-sub">
          {pending
            ? "저장 안 된 보낸 기록도 없어져요."
            : "저장된 주문 기록은 그대로예요."}
        </p>
      </div>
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

  function onFocus(event: FocusEvent) {
    const target = event.target as HTMLElement;
    if (!target.matches('textarea, input:not([type="checkbox"])')) return;
    clearTimeout(afterTyping.current);
    setTyping(true);
  }

  // 누르는 순간 버튼이 나타나 누름을 가로채지 않게, 조금 뒤에 다시 보여 줘요.
  function onBlur() {
    clearTimeout(afterTyping.current);
    afterTyping.current = setTimeout(() => setTyping(false), 250);
  }

  return (
    <div className="flex flex-col gap-3" onFocus={onFocus} onBlur={onBlur}>
      <div>
        {/* 높이를 0으로 줄여 부드럽게 접어요. 접힌 입력창은 누를 수 없어요(inert). */}
        <div
          inert={collapsed}
          className={`grid transition-[grid-template-rows,opacity] duration-[220ms] motion-reduce:transition-none ${collapsed ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"}`}
        >
          <div className="-m-0.5 flex min-h-0 flex-col gap-3 overflow-hidden p-0.5">
            {/* 여기에 붙여넣으라는 뜻으로 처음에는 주색 테두리, 그 뒤로는 누른 동안만. 자동으로 커서를 두면 휴대폰 자판이 올라와서 두지 않아요. */}
            {/* 입력창 모서리의 한 알. 글을 넣으면 쏙 숨어요. */}
            <div className="relative flex flex-col pt-7">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-0 h-7 w-9 overflow-hidden"
              >
                <Art
                  name="face-smile"
                  width={36}
                  height={36}
                  className={`transition-transform duration-500 ease-out motion-reduce:transition-none ${text.trim() ? "translate-y-10" : "translate-y-1"}`}
                />
              </span>
              <textarea
                ref={input}
                onFocus={() => setOpenInput(true)}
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
                className={`rounded-lg border-2 bg-background p-3 placeholder:text-sub ${invite ? "border-primary" : "border-line-strong focus:border-primary"}`}
              />
            </div>
            <button
              type="button"
              onClick={add}
              disabled={!text.trim()}
              className={PRIMARY}
            >
              주문 추가
            </button>
          </div>
        </div>
        {collapsed && (
          <button
            type="button"
            onClick={expandInput}
            className={`${SOFT} w-full`}
          >
            <Icon name="plus" className="mr-1 inline size-5 align-[-3px]" />
            주문 추가하기
          </button>
        )}
      </div>
      <PastOrders
        added={judged.map(({ order }) => order)}
        onPick={addFromHistory}
        onSearching={setFinding}
      />

      {/* 아직 아무것도 없을 때, 붙여넣으면 무엇이 되는지 알려 줘요. */}
      {/* 검색 중에는 숨겨서, 안내가 두 개 겹쳐 보이지 않게 해요. */}
      {items.length === 0 && !text && !finding && (
        <p className="py-6 text-center text-small text-sub">
          {sentToday > 0 ? (
            <>
              <Art
                name="all-done"
                width={96}
                height={96}
                className="berry-appear mx-auto mb-2 block"
              />
              <strong className="block text-body text-foreground">
                오늘 주문을 모두 처리했어요
              </strong>
              보낸 주문 {sentToday}건 · 남은 주문 0건
            </>
          ) : (
            <>
              <BerryArt />
              붙여넣으면 여기에 주문이 정리돼요.
            </>
          )}
        </p>
      )}

      {saveFailed && (
        <div role="alert" className={ERROR_BOX}>
          <p className="text-error">저장이 안 돼요. 화면을 닫지 마세요.</p>
        </div>
      )}

      {doubtful.length > 0 && (
        <section
          id="doubtful"
          aria-label="빠진 주문"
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
              label={`빠진 주문 ${index + 1}번`}
              onRemove={() => remove(item.id)}
            />
          ))}
        </section>
      )}

      {ready.length > 0 && (
        <section aria-label="전달 문자" className="flex flex-col gap-3">
          <h2 className="mt-2 text-strong font-bold">
            <Art
              key={hop}
              name="berry-plain"
              width={28}
              height={28}
              className={`mr-1.5 inline-block align-middle ${hop > 0 ? "berry-hop" : ""}`}
            />
            {formatHeader(ready.length, new Date())}
            {/* 무게는 화면에만 보여 줘요. 보내는 글의 제목은 그대로예요. */}
            {total.grams > 0 && ` · ${kgLabel(total.grams)}`}
            {total.unknown > 0 && (
              <span className="ml-2 text-small font-normal text-sub">
                무게 모름 {total.unknown}건
              </span>
            )}
          </h2>
          <div className="flex items-center gap-4">
            <label className="flex min-h-11 cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={selection.selected.length === ready.length}
                onChange={selection.toggleAll}
                className="size-5"
              />
              전체 선택
            </label>
            {clearButton}
          </div>
          {clearConfirm}

          {/* 화면에서는 최근에 등록한 주문이 위에 와요. 보내는 글의 순서는 그대로예요. */}
          {ready.toReversed().map(({ item, result }, index) => (
            <OrderCard
              key={item.id}
              first={index === 0}
              newest={items.at(-1)?.id}
              item={item}
              result={result}
              label={`${result.number}번 주문`}
              lookup={lookups[postcodeNeeded(result)]}
              onRemove={() => remove(item.id)}
              // 보내기처럼, 확인이 끝나기 전에는 복사하지 않아요.
              checkbox={
                <OrderCheckbox
                  checked={selection.has(item.id)}
                  onChange={() => selection.toggle(item.id)}
                  label={`${result.number}번 주문 선택`}
                />
              }
              onCopy={() => copyOne(item, result)}
              copyDisabled={editing || searching}
            />
          ))}
        </section>
      )}

      {items.length > 0 && text.trim() && (
        <div className="flex flex-col gap-2">
          <p className="text-error">입력한 내용을 추가해 주세요.</p>
        </div>
      )}

      {/* 보낼 주문이 있으면 "보내기"는 늘 탭 바 바로 위에 있어요. 0건이면 두지 않아요.
          알림(z-10)은 이 버튼 위에 보여요. */}
      {ready.length > 0 && !typing && (
        <div className="fixed inset-x-0 bottom-[53px] z-[9] border-t border-line bg-background px-5 py-2">
          {/* 빠지는 주문이 있으면 보내기 전에 한 번만 알려요. */}
          {askingSkip && toCheck > 0 && (
            <div className="mx-auto flex max-w-[536px] items-center justify-between gap-2 pb-1">
              <p role="alert" className="font-semibold text-error">
                확인 필요 {toCheck}건은 빼고 보내요.
              </p>
              <button
                type="button"
                onClick={() => setAskingSkip(false)}
                className={`${TEXT_BUTTON} shrink-0`}
              >
                취소
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() =>
              toCheck > 0 && !askingSkip ? setAskingSkip(true) : send()
            }
            disabled={editing || searching || sending || Boolean(pending)}
            // 글상자에 글이 남아 있으면 "주문 추가"가 핵심 버튼이라 연하게 둬요.
            className={`${text.trim() ? SOFT : PRIMARY} mx-auto block w-full max-w-[536px]`}
          >
            {sending ? (
              <>
                보내는 중 <Berries />
              </>
            ) : searching ? (
              <>
                확인 중 <Berries />
              </>
            ) : (
              `${targets.length}건 보내기`
            )}
          </button>
        </div>
      )}

      {!typing && <ToTop raised={ready.length > 0} />}

      <Toast
        berry
        raised={ready.length > 0}
        error={copyResult === "failed"}
        message={
          copyResult === ""
            ? ""
            : copyResult === "done"
              ? "주소를 복사했어요."
              : "복사하지 못했어요."
        }
        onDone={clearCopyResult}
      />

      {removed && (
        <div
          role="status"
          className={`fixed inset-x-5 z-10 mx-auto flex max-w-[536px] items-center justify-between gap-3 rounded-xl bg-foreground/80 backdrop-blur-sm py-2 pl-5 pr-2 font-bold text-background ${ready.length > 0 && !typing ? "bottom-[128px]" : "bottom-[76px]"}`}
        >
          주문을 삭제했어요.
          <button
            type="button"
            onClick={undoRemove}
            className="min-h-11 shrink-0 cursor-pointer px-3 underline underline-offset-4"
          >
            실행 취소
          </button>
        </div>
      )}

      {pending && !pending.confirmed && (
        <SendConfirm
          names={pending.orders.map((order) => order.name)}
          copied={pending.copied}
          onSent={(price) => confirmSent(pending, false, price)}
          onNotSent={notSent}
        />
      )}

      {pending?.confirmed && failure && (
        <div role="alert" className={ERROR_BOX}>
          <Art
            name="face-flustered"
            width={56}
            height={56}
            className="berry-shake self-center"
          />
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
              {sending ? (
                <>
                  저장 중 <Berries />
                </>
              ) : (
                "다시 저장"
              )}
            </button>
          )}
        </div>
      )}

      {error && (
        <div role="alert" className={ERROR_BOX}>
          <p className="text-error">{error}</p>
        </div>
      )}
      {done > 0 && (
        <SendDone
          count={done}
          onHistory={() => setDone(0)}
          onMore={() => {
            setDone(0);
            window.scrollTo(0, 0);
          }}
        />
      )}
      {/* 떠 있는 버튼에 마지막 내용이 가리지 않게 */}
      {ready.length > 0 && <div aria-hidden="true" className="h-16 shrink-0" />}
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
  onCopy,
  copyDisabled = false,
  onRemove,
  first = false,
  newest,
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
              <span className="min-w-0 flex-1 truncate text-small text-sub">
                {open ? "" : area}
              </span>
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
