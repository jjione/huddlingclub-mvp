// 시작 화면은 앱을 한 번 실행하는 동안(탭을 닫기 전까지) 첫 로그인 화면에서만 보여요.
// app/layout.tsx의 첫 화면 스크립트도 같은 이름을 써요.
export const SPLASH_KEY = "splash-seen";

export function markSplashSeen() {
  try {
    sessionStorage.setItem(SPLASH_KEY, "1");
  } catch {}
}

export function splashSeen() {
  try {
    return sessionStorage.getItem(SPLASH_KEY) === "1";
  } catch {
    // 저장을 못 쓰면 반복해서 보이지 않게 건너뛰어요.
    return true;
  }
}
