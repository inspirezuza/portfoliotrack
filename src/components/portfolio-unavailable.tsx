"use client";
import { useState } from "react";
import { useUiPreferences } from "@/lib/ui/preferences";
import { formatCurrency, formatQuantity } from "@/lib/format";
import type { readStatement } from "@/lib/transactions/offline-statement";
import { Glyph } from "@/components/app-shell";

type Statement = ReturnType<typeof readStatement>;

export function PortfolioUnavailable({ resetAt }: { resetAt: string | null }) {
  const th = useUiPreferences().language === "TH";
  const t = (thai: string, en: string) => (th ? thai : en);
  const [preview, setPreview] = useState<Statement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const date = resetAt
    ? new Intl.DateTimeFormat(th ? "th-TH-u-ca-gregory" : "en-GB", {
        dateStyle: "long",
        timeStyle: "short",
        timeZone: "Asia/Bangkok",
      }).format(new Date(resetAt))
    : null;
  async function openFile(file: File) {
    setBusy(true);
    setError(false);
    setPreview(null);
    try {
      if (file.size > 5 * 1024 * 1024 || !file.name.toLowerCase().endsWith(".xlsx"))
        throw new Error("file");
      const [{ parseTransactionExcelWorkbook }, { readStatement }] = await Promise.all([
        import("@/lib/transactions/excel"),
        import("@/lib/transactions/offline-statement"),
      ]);
      const { rows } = await parseTransactionExcelWorkbook(await file.arrayBuffer());
      setPreview(readStatement(rows));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="pt-outage">
      <article className="pt-panel pt-notice">
        <div className="pt-offline-icon">
          <Glyph name="wallet" size={28} />
        </div>
        <h1>
          {date
            ? t("ฐานข้อมูลถึงขีดจำกัดการใช้งาน", "Database usage limit reached")
            : t("เชื่อมต่อพอร์ตไม่ได้ชั่วคราว", "Portfolio data is temporarily unavailable")}
        </h1>
        <p role="status">
          {date
            ? t(
                "หากใช้โควตาส่งข้อมูลของ Neon ครบแล้ว ให้ลองเปิดพอร์ตอีกครั้งหลังเริ่มรอบใหม่",
                "If Neon’s monthly transfer allowance is exhausted, try again after it resets.",
              )
            : t(
                "ยังโหลดข้อมูลจากฐานข้อมูลไม่ได้ ลองใหม่ภายหลัง หรือเปิดไฟล์ที่เคยส่งออกไว้เพื่อดูรายการ",
                "We can’t reach the database. Try again later or view a previously exported file.",
              )}
        </p>
        {date ? (
          <time dateTime={resetAt ?? undefined}>
            {date} {t("เวลาไทย", "Bangkok time")}
          </time>
        ) : null}
        <div className="pt-actions">
          <button
            type="button"
            className={date ? "secondary-button" : "primary-button"}
            onClick={() => window.location.reload()}
          >
            <Glyph name="refresh" />
            {t("ลองอีกครั้ง", "Try again")}
          </button>
          <label className={date ? "primary-button" : "secondary-button"}>
            {busy ? t("กำลังอ่านไฟล์", "Reading file…") : t("เปิดไฟล์ Excel", "Open Excel file")}
            <input
              className="sr-only"
              type="file"
              disabled={busy}
              accept=".xlsx"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void openFile(file);
              }}
            />
          </label>
        </div>
        <small>
          {t(
            "ใช้ไฟล์ .xlsx ที่ส่งออกจาก PortfolioTrack ไม่เกิน 5 MB ระบบอ่านในเบราว์เซอร์เท่านั้น ไม่มีการอัปโหลดหรือแก้ไขพอร์ต",
            "Use a PortfolioTrack .xlsx export up to 5 MB. Files stay in this browser and cannot change your portfolio.",
          )}
        </small>
        {error && (
          <p role="alert" className="value-negative">
            {t(
              "อ่านไฟล์ไม่ได้ โปรดตรวจสอบรูปแบบและข้อมูลในไฟล์ที่ส่งออก",
              "Could not read the export. Check the file format and rows.",
            )}
          </p>
        )}
        <a href="/test" target="_blank" rel="noreferrer">
          {t("ลองใช้เว็บด้วยข้อมูลจำลอง", "Explore with sample data")}{" "}
          <Glyph name="arrow" size={15} />
        </a>
      </article>
      {preview && (
        <article className="pt-panel pt-statement">
          <div className="pt-between">
            <h2>
              {t("ข้อมูลจากไฟล์", "File preview")} · {preview.transactions.length}{" "}
              {t("รายการ", "trades")}
            </h2>
            <button type="button" className="secondary-button" onClick={() => setPreview(null)}>
              {t("ปิดไฟล์", "Close file")}
            </button>
          </div>
          <p>
            {t("อ่านอย่างเดียว · รายการล่าสุดในไฟล์", "Read only · Last trade in file")}{" "}
            {preview.transactions[0].tradeDate} · {t("ไม่รวมราคาตลาดปัจจุบัน", "No live prices")}
          </p>
          {preview.positions ? (
            <div className="pt-scroll">
              <table>
                <thead>
                  <tr>
                    <th>{t("สินทรัพย์", "Asset")}</th>
                    <th>{t("คงเหลือ", "Quantity")}</th>
                    <th>{t("ต้นทุนเฉลี่ย", "Average cost")}</th>
                    <th>{t("ต้นทุนรวม", "Cost basis")}</th>
                    <th>{t("กำไรขาดทุนที่รับรู้", "Realized P&L")}</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.positions.map((row) => (
                    <tr key={row.symbol}>
                      <td>{row.symbol}</td>
                      <td>{formatQuantity(row.quantity)}</td>
                      <td>
                        {formatCurrency(row.averageCost, {
                          currency: row.currency,
                          maximumFractionDigits: 4,
                        })}
                      </td>
                      <td>{formatCurrency(row.totalCost, { currency: row.currency })}</td>
                      <td>{formatCurrency(row.realizedPnl, { currency: row.currency })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>
              {t(
                "พบรายการขายเกินยอดที่มีในไฟล์ จึงแสดงเฉพาะประวัติ",
                "A sale exceeds the available balance in this file. Showing trade history only.",
              )}
            </p>
          )}
          <details open={!preview.positions}>
            <summary>{t("ประวัติซื้อขาย", "Trade history")}</summary>
            <div className="pt-scroll">
              <table>
                <thead>
                  <tr>
                    <th>{t("วันที่", "Date")}</th>
                    <th>{t("สินทรัพย์", "Asset")}</th>
                    <th>{t("ประเภท", "Side")}</th>
                    <th>{t("จำนวน", "Quantity")}</th>
                    <th>{t("ราคา", "Price")}</th>
                    <th>{t("ค่าธรรมเนียม", "Fees")}</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.transactions.map((r) => (
                    <tr key={r.id}>
                      <td>{r.tradeDate}</td>
                      <td>{r.symbol}</td>
                      <td>{r.side}</td>
                      <td>{formatQuantity(r.quantity)}</td>
                      <td>
                        {formatCurrency(r.price, {
                          currency: r.currency,
                          maximumFractionDigits: 4,
                        })}
                      </td>
                      <td>{formatCurrency(r.fee, { currency: r.currency })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </article>
      )}
    </section>
  );
}
