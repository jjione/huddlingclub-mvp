import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-3 px-5 py-6">
      <h1 className="text-title font-bold">로그인</h1>
      <LoginForm />
    </main>
  );
}
