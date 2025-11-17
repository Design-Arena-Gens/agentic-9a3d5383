"use client";

import { clsx } from "clsx";

export function Field({ label, description, error, required, className, children }) {
  return (
    <label className={clsx("space-y-2 text-sm font-medium text-slate-200", className)}>
      <span className="flex items-center gap-2">
        {label}
        {required ? <span className="text-emerald-300">*</span> : null}
      </span>
      {children}
      {description ? (
        <p className="text-xs font-normal text-slate-400">{description}</p>
      ) : null}
      {error ? <p className="text-xs font-semibold text-rose-400">{error}</p> : null}
    </label>
  );
}

export function Input(props) {
  return (
    <input
      {...props}
      className={clsx(
        "w-full rounded-2xl border border-slate-800 bg-slate-900/60 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/40",
        props.className,
      )}
    />
  );
}

export function Textarea(props) {
  return (
    <textarea
      {...props}
      className={clsx(
        "w-full rounded-2xl border border-slate-800 bg-slate-900/60 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/40",
        props.className,
      )}
    />
  );
}

export function Select({ className, children, ...props }) {
  return (
    <select
      {...props}
      className={clsx(
        "w-full appearance-none rounded-2xl border border-slate-800 bg-slate-900/60 px-4 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/40",
        className,
      )}
    >
      {children}
    </select>
  );
}
