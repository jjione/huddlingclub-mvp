"use client";

import { useActionState, useRef } from "react";
import { login } from "@/app/actions";
import { FIELD, PRIMARY } from "@/app/ui";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, { error: "" });
  const form = useRef<HTMLFormElement>(null);

  return (
    <form ref={form} action={formAction} className="flex flex-col gap-3">
      {/* 폰이 번호를 저장할 수 있게 이름 칸을 숨겨 두어요. 화면에는 보이지 않아요. */}
      <input
        type="text"
        name="username"
        autoComplete="username"
        defaultValue="농장주"
        readOnly
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
      />
      <label className="flex flex-col gap-1">
        비밀번호 6자리를 입력하세요
        <input
          name="password"
          type="password"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          autoComplete="current-password"
          required
          // 숫자 6자리를 다 누르면 로그인 버튼을 누르지 않아도 바로 넘어가요.
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, "");
            event.target.value = digits;
            if (digits.length === 6 && !pending) form.current?.requestSubmit();
          }}
          className={FIELD}
        />
      </label>
      {state.error && !pending && (
        <p role="alert" className="text-error">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={PRIMARY}>
        {pending ? "로그인 중 · · ·🫐" : "로그인"}
      </button>
      <p className="text-small text-sub">
        번호가 기억나지 않으면 가족에게 물어보세요.
      </p>
    </form>
  );
}
