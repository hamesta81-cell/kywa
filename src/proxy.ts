import { NextResponse } from "next/server";

// 2026-12-10 사이트 운영 종료: 모든 주소(화면·API·업로드 파일)를 막는다.
// 다시 열려면 이 파일을 지우고 배포한다. 서버 디스크(DATA_DIR)의 자료는 건드리지 않는다.
const CLOSED_HTML = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>운영 종료</title></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:sans-serif;color:#333">
<p>이 사이트는 운영을 마쳤습니다.</p>
</body></html>`;

export function proxy() {
  return new NextResponse(CLOSED_HTML, {
    status: 503,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}

export const config = {
  matcher: "/:path*",
};
