import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // 개발 중 로그인하지 않은 모습을 보려고 127.0.0.1 주소로 여는 것을 허용해요 (배포에는 영향 없음).
  allowedDevOrigins: ["127.0.0.1"],
  partialPrefetching: true,
  // 개발 중 터미널에 서버 함수의 입력값(고객 정보, 비밀번호)이 찍히지 않게 해요.
  logging: {
    serverFunctions: false,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
