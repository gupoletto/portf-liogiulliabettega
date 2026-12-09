"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Panel({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mx-auto w-full max-w-3xl pb-24">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-5xl leading-none">{title}</h1>
          {description && <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/60">{description}</p>}
        </div>
        {actions}
      </header>
      <div className="space-y-6">{children}</div>
    </section>
  );
}

export function Card({ title, description, children }: { title?: string; description?: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-white p-5 shadow-[0_1px_0_rgba(0,0,0,0.03)] md:p-7">
      {title && (
        <div className="mb-5">
          <h2 className="label text-ink/80">{title}</h2>
          {description && <p className="mt-1.5 text-[0.8rem] leading-relaxed text-ink/50">{description}</p>}
        </div>
      )}
      <div className="space-y-5">{children}</div>
    </div>
  );
}

function Label({ htmlFor, label, hint, counter }: { htmlFor: string; label: string; hint?: ReactNode; counter?: string }) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-3">
      <label htmlFor={htmlFor} className="text-[0.8rem] font-medium text-ink/80">
        {label}
        {hint && <span className="ml-2 font-normal text-ink/45">{hint}</span>}
      </label>
      {counter && <span className="label text-[0.6rem] text-ink/35">{counter}</span>}
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-ink/12 bg-paper/40 px-3.5 py-2.5 text-base text-ink outline-none md:text-[0.95rem] transition placeholder:text-ink/30 hover:border-ink/25 focus:border-ink focus:bg-white focus:ring-4 focus:ring-ink/5";

type InputProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: ReactNode;
  placeholder?: string;
  maxLength?: number;
  type?: string;
  prefix?: string;
  className?: string;
};

export function TextField({ label, value, onChange, hint, placeholder, maxLength, type = "text", prefix, className }: InputProps) {
  const id = useId();
  return (
    <div className={className}>
      <Label htmlFor={id} label={label} hint={hint} counter={maxLength ? `${value.length}/${maxLength}` : undefined} />
      <div className="flex items-stretch">
        {prefix && (
          <span className="flex items-center rounded-l-xl border border-r-0 border-ink/12 bg-ink/[0.03] px-3 text-sm text-ink/45">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type={type}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          onChange={(e) => onChange(e.target.value)}
          className={cn(inputClass, prefix && "rounded-l-none")}
        />
      </div>
    </div>
  );
}

export function TextArea({
  label,
  value,
  onChange,
  hint,
  placeholder,
  maxLength,
  rows = 4,
}: Omit<InputProps, "type" | "prefix"> & { rows?: number }) {
  const id = useId();
  return (
    <div>
      <Label htmlFor={id} label={label} hint={hint} counter={maxLength ? `${value.length}/${maxLength}` : undefined} />
      <textarea
        id={id}
        value={value}
        rows={rows}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputClass, "resize-y leading-relaxed")}
      />
    </div>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  hint?: ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-xl border border-ink/10 px-4 py-3 text-left transition hover:border-ink/25"
    >
      <span>
        <span className="block text-[0.9rem] font-medium">{label}</span>
        {hint && <span className="mt-0.5 block text-[0.78rem] text-ink/50">{hint}</span>}
      </span>
      <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", checked ? "bg-ink" : "bg-ink/15")}>
        <span
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-[1.375rem]" : "translate-x-0.5",
          )}
        />
      </span>
    </button>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div>
      {label && <p className="mb-1.5 text-[0.8rem] font-medium text-ink/80">{label}</p>}
      <div className="inline-flex rounded-xl border border-ink/12 bg-paper/40 p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-lg px-3.5 py-1.5 text-sm transition",
              value === o.value ? "bg-ink text-paper shadow" : "text-ink/60 hover:text-ink",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Button({
  children,
  onClick,
  variant = "secondary",
  disabled,
  type = "button",
  className,
  title,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
  title?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40",
        variant === "primary" && "bg-ink text-paper hover:bg-ink/85",
        variant === "secondary" && "border border-ink/15 bg-white text-ink hover:border-ink/40",
        variant === "ghost" && "text-ink/70 hover:bg-ink/5 hover:text-ink",
        variant === "danger" && "text-safelight hover:bg-safelight/10",
        className,
      )}
    >
      {children}
    </button>
  );
}

export const ITALIC_HINT = "Use *asteriscos* para itálico";
