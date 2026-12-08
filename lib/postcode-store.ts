// 찾은 우편번호는 화면이 열려 있는 동안만 기억해요. 저장하지 않아요 (D8).

export type Lookup =
  | { status: "loading" }
  | { status: "found"; postcode: string; apartment: boolean }
  | { status: "none" }
  | { status: "multiple"; apartment: boolean }
  | { status: "error" };

type Lookups = Record<string, Lookup>;

export const NO_LOOKUPS: Lookups = {};

let lookups: Lookups = NO_LOOKUPS;
const listeners = new Set<() => void>();

function set(next: Lookups) {
  lookups = next;
  listeners.forEach((listener) => listener());
}

export function getLookups() {
  return lookups;
}

export function subscribeLookups(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function search(address: string): Promise<Lookup> {
  try {
    const response = await fetch("/api/postcode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address }),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return { status: "error" };
    return await response.json();
  } catch {
    return { status: "error" };
  }
}

// 같은 주소는 한 번만 찾아요. force는 "다시 찾기"예요.
export async function lookUp(address: string, force = false) {
  if (!force && lookups[address]) return;
  const loading: Lookup = { status: "loading" };
  set({ ...lookups, [address]: loading });
  const result = await search(address);
  // 그사이 "모두 비우기"를 했으면 결과를 버려요.
  if (lookups[address] === loading) set({ ...lookups, [address]: result });
}

export function clearLookups() {
  set(NO_LOOKUPS);
}
