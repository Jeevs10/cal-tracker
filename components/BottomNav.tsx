"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, CalendarDays, Camera, Trophy, Target } from "lucide-react";

const items = [
  { href: "/today", label: "Today", Icon: Home },
  { href: "/calendar", label: "Calendar", Icon: CalendarDays },
  { href: "/log/food", label: "Log", Icon: Camera },
  { href: "/achievements", label: "Awards", Icon: Trophy },
  { href: "/goals", label: "Goals", Icon: Target },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 flex border-t-4 border-border bg-card/95 backdrop-blur"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {items.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        const isLog = href === "/log/food";
        return (
          <Link
            key={href}
            href={href}
            className={`flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-xs transition-colors ${
              active ? "text-primary" : "text-muted-foreground"
            }`}
          >
            <span
              className={
                isLog
                  ? "clay-btn flex h-12 w-12 -translate-y-2 items-center justify-center rounded-full bg-primary text-primary-foreground"
                  : `flex h-7 items-center justify-center transition-transform ${active ? "scale-110" : ""}`
              }
            >
              <Icon size={isLog ? 24 : 22} strokeWidth={active ? 2.75 : 2.25} />
            </span>
            <span className="font-bold">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
