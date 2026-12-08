import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Card({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold tracking-wide">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  );
}

type Variant = "primary" | "danger" | "ghost" | "red" | "blue";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-emerald-600 hover:bg-emerald-500",
  danger: "bg-rose-700 hover:bg-rose-600",
  ghost: "bg-slate-800 hover:bg-slate-700",
  red: "bg-red-600 hover:bg-red-500",
  blue: "bg-blue-600 hover:bg-blue-500",
};

export function Button({ variant = "ghost", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={`rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
    />
  );
}

export function ErrorText({ message }: { message: string | null }) {
  return message ? <p className="mt-3 rounded-lg bg-rose-950/60 px-3 py-2 text-sm text-rose-300">{message}</p> : null;
}

export const inputClass =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-sky-500";
