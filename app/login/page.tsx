import { LoginScreen } from "./login-screen";

export default function LoginPage() {
  return (
    <div className="flex flex-1 flex-col bg-[#f6f4fc]">
      <main className="mx-auto flex w-full max-w-sm flex-col gap-3 px-5 py-6">
        <LoginScreen />
      </main>
    </div>
  );
}
