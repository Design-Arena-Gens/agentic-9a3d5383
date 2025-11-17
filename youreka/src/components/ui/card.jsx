"use client";

import { clsx } from "clsx";

export function Card({ children, className }) {
  return (
    <div
      className={clsx(
        "rounded-3xl border border-slate-800/80 bg-slate-900/40 p-6 shadow-xl shadow-slate-900/40 backdrop-blur",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        {subtitle ? <p className="text-sm text-slate-400">{subtitle}</p> : null}
      </div>
      {action ? <div className="flex items-center gap-2">{action}</div> : null}
    </div>
  );
}

export function CardContent({ children, className }) {
  return <div className={clsx("space-y-4", className)}>{children}</div>;
}
