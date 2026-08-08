"use client";

import { motion } from "motion/react";
import { ReactNode } from "react";

export function SubmitButton({ children }: { children: ReactNode }) {
  return (
    <motion.button
      type="submit"
      className="rounded-full bg-[var(--ink)] px-6 py-3 text-sm font-medium text-[var(--bg)]"
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
    >
      {children}
    </motion.button>
  );
}
