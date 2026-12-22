"use client";
import { Eye, EyeOff } from "lucide-react";
import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { inputClass } from "@/components/ui/field";

export function PasswordInput({ label, id, hint, ...input }: { label: string; id: string; hint?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  const [shown, setShown] = useState(false);
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <div className="relative">
        <input id={id} name={id} type={shown ? "text" : "password"} className={`${inputClass} pr-12`} aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
        <button type="button" onClick={() => setShown(!shown)} aria-pressed={shown} className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md text-muted">
          {shown ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          <span className="sr-only">Show password</span>
        </button>
      </div>
      {hint ? <p id={`${id}-hint`} className="text-sm text-muted">{hint}</p> : null}
    </div>
  );
}
