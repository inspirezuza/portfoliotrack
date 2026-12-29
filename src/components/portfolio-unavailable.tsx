"use client";

import { useUiPreferences } from "@/lib/ui/preferences";

export function PortfolioUnavailable() {
  const thai = useUiPreferences().language === "TH";
  return (
    <section className="login-page">
      <article className="surface-card login-card" role="status">
        <p className="eyebrow">PortfolioTrack</p>
        <h1>
          {thai ? "ข้อมูลพอร์ตไม่พร้อมใช้งานชั่วคราว" : "Portfolio data is temporarily unavailable"}
        </h1>
        <p className="field-hint">
          {thai
            ? "ขณะนี้เชื่อมต่อฐานข้อมูลไม่ได้ โปรดลองอีกครั้งในภายหลัง"
            : "We can’t connect to the database. Please try again later."}
        </p>
        <button type="button" className="primary-button" onClick={() => window.location.reload()}>
          {thai ? "ลองอีกครั้ง" : "Try again"}
        </button>
      </article>
    </section>
  );
}
