"use client";

import { motion } from "motion/react";
import { ReactNode } from "react";

export function Button({
  children,
  onClick,
  disabled,
  variant = "ghost",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "solid" | "ghost";
}) {
  const base =
    "rounded-full px-4 py-2 text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed";
  const styles =
    variant === "solid"
      ? "bg-[var(--ink)] text-[var(--bg)] hover:bg-white"
      : "panel text-[var(--muted)] hover:text-[var(--ink)]";

  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${styles}`}
      whileHover={disabled ? undefined : { scale: 1.03 }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
    >
      {children}
    </motion.button>
  );
}
