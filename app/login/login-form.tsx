"use client";

import { useActionState } from "react";
import { login } from "@/app/actions";
import { FIELD, PRIMARY } from "@/app/ui";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, {
    error: "",
    email: "",
  });

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        이메일
        <input
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={state.email}
          required
          className={FIELD}
        />
      </label>
      <label className="flex flex-col gap-1">
        비밀번호
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={FIELD}
        />
      </label>
      {state.error && !pending && (
        <p role="alert" className="text-error">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className={PRIMARY}
      >
        {pending ? "로그인 중 · · ·🫐" : "로그인"}
      </button>
    </form>
  );
}
