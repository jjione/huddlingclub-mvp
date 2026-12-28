// 연습을 어디까지 했는지 계정별로 이 휴대폰에만 기억해요. 고객 정보는 담지 않아요.
// 값이 없으면 아직 시작하지 않은 것(not_started)이에요.
export type OnboardingStatus = "in_progress" | "completed" | "skipped";

const key = (userId: string) => `onboarding:${userId}`;

export function getStatus(userId: string): OnboardingStatus | "not_started" {
  try {
    const value = window.localStorage.getItem(key(userId));
    return (value as OnboardingStatus | null) ?? "not_started";
  } catch {
    // 기억할 수 없으면 매번 뜨지 않게 끝낸 것으로 봐요.
    return "completed";
  }
}

export function setStatus(userId: string, status: OnboardingStatus) {
  try {
    window.localStorage.setItem(key(userId), status);
  } catch {
    // 저장하지 못해도 연습은 할 수 있어요.
  }
}
