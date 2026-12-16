// 한 번에 받을 수 있는 줄 수 (Supabase 기본값)
const ROWS = 1000;

// 나눠서 끝까지 읽어요. 하나라도 실패하면 null이에요.
export async function readAll<T>(
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: unknown }>,
) {
  const rows: T[] = [];
  for (let from = 0; ; from += ROWS) {
    const { data, error } = await page(from, from + ROWS - 1);
    if (error || !data) return null;
    rows.push(...data);
    if (data.length < ROWS) return rows;
  }
}
