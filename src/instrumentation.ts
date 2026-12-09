// 2026-12-10 사이트 운영 종료 후 서버 자료 파기: Render 영구 디스크(DATA_DIR=/var/data)의 파일을 모두 지운다.
// 서버가 켜질 때 한 번 실행되고, 다 지우면 표시 파일(.wiped_20261210.json, 개수·크기만)을 남겨 다시 돌지 않는다.
// Render 리눅스 서버에서만 동작한다(로컬 개발 폴더는 건드리지 않음).
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const dir = process.env.DATA_DIR;
    const onRender = Boolean(process.env.RENDER || process.env.RENDER_SERVICE_ID);
    if (process.platform !== "linux" || !onRender || dir !== "/var/data" || !fs.existsSync(dir)) return;
    const mark = path.join(dir, ".wiped_20261210.json");
    if (fs.existsSync(mark)) return;

    let files = 0;
    let bytes = 0;
    const walk = (p: string) => {
      for (const e of fs.readdirSync(p, { withFileTypes: true })) {
        const q = path.join(p, e.name);
        if (e.isDirectory()) walk(q);
        else {
          files += 1;
          try {
            bytes += fs.statSync(q).size;
          } catch {}
        }
      }
    };
    let failed = 0;
    for (const name of fs.readdirSync(dir)) {
      if (name === "lost+found") continue;
      const p = path.join(dir, name);
      try {
        if (fs.statSync(p).isDirectory()) walk(p);
        else {
          files += 1;
          bytes += fs.statSync(p).size;
        }
        fs.rmSync(p, { recursive: true, force: true });
      } catch {
        failed += 1;
      }
    }
    if (failed === 0) {
      fs.writeFileSync(mark, JSON.stringify({ wipedAt: new Date().toISOString(), files, bytes }), "utf-8");
    }
    console.log(`[data-wipe] removed files=${files} bytes=${bytes} failed=${failed}`);
  } catch (e) {
    console.error("[data-wipe] error", e);
  }
}
