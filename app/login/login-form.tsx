"use client";

import { Art, Berries } from "@/app/berry";
import { useActionState, useRef, useState } from "react";
import { login } from "@/app/actions";
import { PRIMARY } from "@/app/ui";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, { error: "" });
  const form = useRef<HTMLFormElement>(null);
  // 눌린 숫자 개수. 네모 칸에 점을 몇 개 찍을지만 알면 돼요. 번호 자체는 아래 입력칸에만 있어요.
  const [count, setCount] = useState(0);
  const [focused, setFocused] = useState(false);

  return (
    <form
      ref={form}
      action={formAction}
      // 로그인이 끝나 입력칸이 비워지면 네모 칸도 같이 비워요.
      onReset={() => setCount(0)}
      className="flex flex-col gap-3"
    >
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
      {/* 이 화면의 제목이에요. 번호칸과 한 묶음으로 보이게 가깝게 둬요. */}
      <h1 className="-mb-1 text-center text-strong font-bold">
        <label htmlFor="password">비밀번호 6자리를 입력하세요</label>
      </h1>
      {/* 진짜 입력칸은 하나이고, 네모 6칸은 그 위에 보이는 모양이에요. 폰의 번호 저장·붙여넣기도 그대로 돼요. */}
      <div className="relative">
        <div className="flex gap-2" aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className={`flex h-14 min-w-0 flex-1 items-center justify-center rounded-lg bg-background text-title font-bold ${
                focused && index === Math.min(count, 5)
                  ? "border-2 border-foreground"
                  : "border border-line-strong"
              }`}
            >
              {index < count ? "•" : ""}
            </div>
          ))}
        </div>
        <input
          id="password"
          name="password"
          type="password"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          autoComplete="current-password"
          required
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          // 숫자 6자리를 다 누르면 로그인 버튼을 누르지 않아도 바로 넘어가요.
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, "");
            event.target.value = digits;
            setCount(digits.length);
            if (digits.length === 6 && !pending) form.current?.requestSubmit();
          }}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </div>
      {state.error && !pending && (
        <p
          role="alert"
          className="flex items-center justify-center gap-2 text-error"
        >
          <Art name="face-sad" width={32} height={32} className="shrink-0" />
          {state.error}
        </p>
      )}
      {/* 입력과 버튼은 조금 띄워요. */}
      <button type="submit" disabled={pending} className={`${PRIMARY} mt-2`}>
        {pending ? (
          <>
            로그인 중 <Berries />
          </>
        ) : (
          "로그인"
        )}
      </button>
      <p className="text-center text-small text-sub">
        번호가 기억나지 않으면 가족에게 물어보세요.
      </p>
    </form>
  );
}
