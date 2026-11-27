"use client";
import { SessionProvider } from "next-auth/react";
import { usePathname } from "next/navigation";

export default function AuthProvider({ children }) {
  const pathname = usePathname();
  const protectedPage = ["/dashboard", "/table", "/profile"].some(route => pathname === route || pathname?.startsWith(`${route}/`));
  return protectedPage ? <SessionProvider refetchOnWindowFocus={false}>{children}</SessionProvider> : children;
}
