import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

// 2026-12-10 사이트 운영 종료: 모든 주소(화면·API·업로드 파일)를 막는다.
// 다시 열려면 이 파일을 지우고 배포한다.
// 2026-12-10 서버 자료 파기(커밋 d79a329·35f5910, 디스크 159개 삭제) 확인용으로 x-data-status 머리글에 폴더별 남은 파일 수와 지운 개수만 싣는다(이름·내용 없음).
const CLOSED_HTML = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>운영 종료</title></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:sans-serif;color:#333">
<p>이 사이트는 운영을 마쳤습니다.</p>
</body></html>`;

function countFiles(dir: string): number {
  let n = 0;
  const walk = (p: string) => {
    for (const e of fs.readdirSync(p, { withFileTypes: true })) {
      if (e.name === "lost+found" || e.name === ".wiped_20261210.json") continue;
      if (e.isDirectory()) walk(path.join(p, e.name));
      else n += 1;
    }
  };
  walk(dir);
  return n;
}

function dataStatus(): string {
  const parts: string[] = [];
  try {
    parts.push(`fsroot=${fs.existsSync("/") ? 1 : 0}`);
    parts.push(`cwd=${process.cwd()}`);
    parts.push(`env=${process.env.DATA_DIR ?? "none"}`);
    const dirs = Array.from(
      new Set([process.env.DATA_DIR, "/var/data", path.join(process.cwd(), "data")].filter((d): d is string => Boolean(d))),
    );
    for (const d of dirs) {
      if (!fs.existsSync(d)) {
        parts.push(`${d}:none`);
        continue;
      }
      const mark = path.join(d, ".wiped_20261210.json");
      const m = fs.existsSync(mark) ? JSON.parse(fs.readFileSync(mark, "utf-8")) : null;
      parts.push(`${d}:remaining=${countFiles(d)},wiped=${m ? `${m.files}files/${m.bytes}B` : "no"}`);
    }
    const r = "/tmp/kywa_wipe_result.json";
    if (fs.existsSync(r)) {
      const res = JSON.parse(fs.readFileSync(r, "utf-8"));
      parts.push(`boot=${res.at},onRender=${res.onRender ? 1 : 0}${res.error ? `,err=${res.error}` : ""}`);
    } else parts.push("boot=none");
  } catch (e) {
    parts.push(`error=${String(e)}`);
  }
  return parts.join("; ").replace(/[^\x20-\x7e]/g, "?").slice(0, 1000);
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
