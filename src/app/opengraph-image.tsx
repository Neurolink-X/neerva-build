import { ImageResponse } from "next/og";

export const alt = "NEERVA BUILD — Build better. Buy smarter.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 68, background: "#f5f4ef", color: "#26382e", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 27, letterSpacing: 5, fontWeight: 700 }}>
        <svg width="54" height="54" viewBox="0 0 180 183"><path fill="#075BBE" d="M0 183V83Q0 66 14 57L44 42Q56 36 70 45L180 128V183L68 103Z"/><path fill="#084487" d="M114 45 180 0V129L114 79Z"/><path stroke="#fff" strokeWidth="4" d="M139 50V91M153 38V101M167 25V112"/><path fill="#063673" d="M1 73Q8 57 24 68L180 183V136L70 45Q56 36 44 42L14 57Q4 63 1 73Z"/><path fill="#F5AE1A" d="M0 148 68 94 180 183H151L74 117 36 151V183H0Z"/><g fill="#F5AE1A"><rect x="60" y="140" width="13" height="13"/><rect x="78" y="140" width="13" height="13"/><rect x="60" y="158" width="13" height="13"/><rect x="78" y="158" width="13" height="13"/></g></svg>
        NEERVA BUILD
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 72, lineHeight: 1.04, fontWeight: 600 }}><span>Build better.</span><span style={{ color: "#d55d36" }}>Buy smarter.</span></div>
        <div style={{ maxWidth: 820, color: "#687268", fontSize: 27 }}>Construction materials, dealer quotations and home planning in one place.</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", color: "#687268", fontSize: 20 }}><span>India-first construction marketplace</span><span>Kanpur · open to other cities</span></div>
    </div>,
    { ...size },
  );
}
