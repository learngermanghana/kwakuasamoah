"use client";

import { usePathname } from "next/navigation";

export function FloatingLinks({ children }: { children: React.ReactNode }) {
  return usePathname().startsWith("/foundation") ? null : children;
}
