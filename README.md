# basket · 농장 택배 주문 MVP

블루베리 농장의 주문 문자를 정리해 택배기사에게 보내고, 로컬 매장 납품과 통계를 기록하는 웹 앱이에요. 허들링 클럽 6회차 프로젝트예요.

- 배포: https://huddlingclub-mvp.vercel.app
- 기술: Next.js, TypeScript, Tailwind CSS, Supabase, Vercel

## 내 컴퓨터에서 실행하기

`.env.local`에 Supabase 값 등이 필요해요. 이 파일은 GitHub에 올리지 않아요.

```bash
npm install
npm run dev
```

브라우저에서 http://localhost:3000 을 열어요. 시험은 `npm test`예요.

## 문서

- [PRD](docs/04_prd.md): 무엇을 만드는지
- [디자인 규칙](docs/design.md): 화면 모양
- [결정](docs/decisions.md): 정한 것과 바뀐 것
- [슬라이스](docs/slices.md): 만든 순서
- [작업 규칙](CLAUDE.md)
