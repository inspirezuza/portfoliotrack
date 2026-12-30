"use client";
import { useState, type ReactNode } from "react";
import { Glyph } from "@/components/app-shell";

export function Overview({
  label,
  value,
  th,
  valueChart,
  comparison,
  metrics,
  allocation,
  children,
}: {
  label: string;
  value: string;
  th: boolean;
  valueChart: ReactNode;
  comparison: ReactNode;
  metrics: ReactNode;
  allocation: ReactNode;
  children: ReactNode;
}) {
  const [comparing, setComparing] = useState(false);
  const [masked, setMasked] = useState(false);
  return (
    <div className="pt-overview" data-masked={masked}>
      <div className="pt-grid">
        <article className="pt-panel pt-value">
          <div className="pt-value-head">
            <div className="pt-value-label">
              {label}
              <button
                onClick={() => setMasked(!masked)}
                aria-pressed={masked}
                aria-label={th ? "ซ่อนหรือแสดงยอดเงิน" : "Toggle balances"}
              >
                <Glyph size={17} name={masked ? "hidden" : "eye"} />
              </button>
            </div>
            <div className="pt-tabs">
              <button aria-pressed={!comparing} onClick={() => setComparing(false)}>
                {th ? "มูลค่า" : "Value"}
              </button>
              <button aria-pressed={comparing} onClick={() => setComparing(true)}>
                {th ? "เปรียบเทียบ" : "Compare"}
              </button>
            </div>
          </div>
          <div className="pt-amount">{masked ? "••••••" : value}</div>
          {comparing ? comparison : valueChart}
          {metrics}
        </article>
        {allocation}
      </div>
      {children}
    </div>
  );
}
