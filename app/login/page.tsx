import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-4 p-4">
      <h1 className="text-xl font-bold">로그인</h1>
      <LoginForm />
    </main>
  );
}
