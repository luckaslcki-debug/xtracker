import { ImageResponse } from "next/og";
import { fmtKd } from "@/lib/format";
import { GAMES, PLATFORM_LABEL } from "@/lib/games";
import { loadProfile } from "@/services/profile";
import { parseParams } from "./params";

export const runtime = "nodejs";
export const alt = "xtracker Spielerprofil";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({ params }: { params: { game: string; platform: string; name: string } }) {
  let title = "xtracker";
  let sub = "Game Stats Tracker";
  let kd = "";
  let rank = "";
  let hue = "#ff7a30";
  const q = parseParams(params);
  if (q.success) {
    try {
      const p = await loadProfile(q.data.game, q.data.platform, q.data.name);
      title = p.name;
      sub = `${GAMES[p.game].name} · ${PLATFORM_LABEL[p.platform]}`;
      kd = p.overview.kd === null ? "" : fmtKd(p.overview.kd);
      rank = p.rankLabel ?? "";
      hue = GAMES[p.game].hue;
    } catch {
      /* generic card */
    }
  }
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 70, background: "linear-gradient(135deg,#090b11 0%,#141a28 100%)", color: "#ebeef6" }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 38, fontWeight: 800 }}>
          <span style={{ color: "#ff7a30" }}>x</span>
          <span>tracker</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 30, color: hue }}>{sub}</div>
          <div style={{ display: "flex", fontSize: 96, fontWeight: 800, letterSpacing: -2, marginTop: 8 }}>{title.slice(0, 22)}</div>
        </div>
        <div style={{ display: "flex", gap: 60 }}>
          {kd && (
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 26, color: "#8c96aa" }}>K/D</div>
              <div style={{ display: "flex", fontSize: 64, fontWeight: 800 }}>{kd}</div>
            </div>
          )}
          {rank && (
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 26, color: "#8c96aa" }}>Rang</div>
              <div style={{ display: "flex", fontSize: 64, fontWeight: 800 }}>{rank}</div>
            </div>
          )}
        </div>
      </div>
    ),
    { ...size },
  );
}
