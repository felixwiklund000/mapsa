"use client";

// Knapp i ett formulär som kör en server action. Visar att den arbetar, och
// kan be om bekräftelse först (t.ex. "Ta bort").

import { useFormStatus } from "react-dom";

export function ActionButton({
  children,
  confirm,
  variant = "secondary",
  name,
  value,
}: {
  children: React.ReactNode;
  confirm?: string;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  const styles = {
    primary: "bg-ink text-canvas hover:bg-ink/90",
    secondary: "bg-fill text-ink hover:bg-line",
    danger: "text-[#b3261e] hover:bg-[#fbe9e7]",
    ghost: "text-muted hover:bg-fill hover:text-ink",
  };
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors disabled:opacity-50 ${styles[variant]}`}
    >
      {pending ? "Vänta…" : children}
    </button>
  );
}
