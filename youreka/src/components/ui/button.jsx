"use client";

import { forwardRef } from "react";
import { Slot } from "@radix-ui/react-slot";
import { clsx } from "clsx";

const buttonVariants = {
  primary:
    "bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/30 hover:bg-emerald-400 focus-visible:outline-emerald-300",
  outline:
    "border border-emerald-400/60 text-emerald-200 hover:border-emerald-300 hover:text-emerald-100 focus-visible:outline-emerald-300",
  ghost: "text-slate-300 hover:bg-slate-800/60 focus-visible:outline-emerald-300",
  danger:
    "bg-rose-500 text-white shadow-lg shadow-rose-500/30 hover:bg-rose-400 focus-visible:outline-rose-300",
};

export const Button = forwardRef(function Button(
  { variant = "primary", className, children, icon: Icon, asChild = false, ...props },
  ref,
) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      ref={ref}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50",
        buttonVariants[variant],
        className,
      )}
      {...props}
    >
      {Icon ? <Icon className="h-5 w-5" /> : null}
      {children}
    </Comp>
  );
});
