import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

// 2026-12-10 사이트 운영 종료: 모든 주소(화면·API·업로드 파일)를 막는다.
// 다시 열려면 이 파일을 지우고 배포한다.
// 서버 자료 파기(src/instrumentation.ts) 확인용으로 x-data-status 머리글에 남은 파일 수와 지운 개수만 싣는다(이름·내용 없음).
const CLOSED_HTML = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>운영 종료</title></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:sans-serif;color:#333">
<p>이 사이트는 운영을 마쳤습니다.</p>
</body></html>`;

function dataStatus(): string {
  try {
    const dir = process.env.DATA_DIR;
    if (!dir || !fs.existsSync(dir)) return "no-data-dir";
    let remaining = 0;
    const walk = (p: string) => {
      for (const e of fs.readdirSync(p, { withFileTypes: true })) {
        if (e.name === "lost+found") continue;
        if (e.isDirectory()) walk(path.join(p, e.name));
        else remaining += 1;
      }
    };
    walk(dir);
    const markPath = path.join(dir, ".wiped_20261210.json");
    if (!fs.existsSync(markPath)) return `remaining=${remaining}; wiped=no`;
    const m = JSON.parse(fs.readFileSync(markPath, "utf-8"));
    return `remaining=${remaining - 1}; wiped_files=${m.files}; wiped_bytes=${m.bytes}; at=${m.wipedAt}`;
  } catch {
    return "error";
  }
}

export function proxy() {
  return new NextResponse(CLOSED_HTML, {
    status: 503,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
      "x-data-status": dataStatus(),
    },
  });
}

export const config = {
  matcher: "/:path*",
};
