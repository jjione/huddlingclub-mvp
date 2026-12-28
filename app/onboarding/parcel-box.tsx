// 작은 보라색 택배 상자 그림
export function ParcelBox({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <path d="M16 3 29 9.5 16 16 3 9.5Z" fill="#B5A2FF" />
      <path d="M3 9.5 16 16v13L3 22.5Z" fill="#6554C0" />
      <path d="M29 9.5 16 16v13l13-6.5Z" fill="#54449F" />
      <path d="m9 6.5 13 6.5v6l-4-2v-2L5 8.5Z" fill="#F0EDFC" />
    </svg>
  );
}
