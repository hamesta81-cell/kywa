// 2026-12-10 사이트 운영 종료 후 서버 자료 파기.
// 서버가 켜질 때 한 번, 사이트가 자료를 두던 폴더(DATA_DIR, /var/data, 프로젝트 data/) 안 파일을 모두 지운다.
// 지운 폴더에는 표시 파일(.wiped_20261210.json, 개수·크기만)을 남겨 다시 돌지 않게 하고,
// 결과 요약은 /tmp/kywa_wipe_result.json에 적어 proxy의 x-data-status 머리글로 확인한다.
// Render 리눅스 서버에서만 동작한다(로컬 개발 폴더는 건드리지 않음).
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const fs = await import("node:fs");
  const path = await import("node:path");
  const result: { at: string; cwd: string; env: string | null; onRender: boolean; dirs: unknown[]; error?: string } = {
    at: new Date().toISOString(),
    cwd: process.cwd(),
    env: process.env.DATA_DIR ?? null,
    onRender: false,
    dirs: [],
  };
  try {
    const onRender =
      process.platform === "linux" &&
      (process.cwd().startsWith("/opt/render") || Boolean(process.env.RENDER || process.env.RENDER_SERVICE_ID));
    result.onRender = onRender;
    if (onRender) {
      const cands = Array.from(
        new Set([process.env.DATA_DIR, "/var/data", path.join(process.cwd(), "data")].filter((d): d is string => Boolean(d))),
      );
      for (const dir of cands) {
        const info = { dir, exists: fs.existsSync(dir), files: 0, bytes: 0, failed: 0, skipped: false };
        if (info.exists) {
          const mark = path.join(dir, ".wiped_20261210.json");
          if (fs.existsSync(mark)) info.skipped = true;
          else {
            const walk = (p: string) => {
              for (const e of fs.readdirSync(p, { withFileTypes: true })) {
                const q = path.join(p, e.name);
                if (e.isDirectory()) walk(q);
                else {
                  info.files += 1;
                  try {
                    info.bytes += fs.statSync(q).size;
                  } catch {}
                }
              }
            };
            for (const name of fs.readdirSync(dir)) {
              if (name === "lost+found") continue;
              const p = path.join(dir, name);
              try {
                if (fs.statSync(p).isDirectory()) walk(p);
                else {
                  info.files += 1;
                  info.bytes += fs.statSync(p).size;
                }
                fs.rmSync(p, { recursive: true, force: true });
              } catch {
                info.failed += 1;
              }
            }
            if (info.failed === 0) {
              fs.writeFileSync(
                mark,
                JSON.stringify({ wipedAt: result.at, files: info.files, bytes: info.bytes }),
                "utf-8",
              );
            }
          }
        }
        result.dirs.push(info);
      }
    }
  } catch (e) {
    result.error = String(e);
  }
  try {
    fs.writeFileSync("/tmp/kywa_wipe_result.json", JSON.stringify(result), "utf-8");
  } catch {}
  console.log("[data-wipe]", JSON.stringify(result));
}
