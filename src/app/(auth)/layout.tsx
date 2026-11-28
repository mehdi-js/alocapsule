import type { ReactNode } from "react";

/** ورود و تعیین رمز هم در تم صنعتی تیره‌ی فروشگاه‌اند (ریدیزاین) */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="theme-industrial bg-industrial bg-surface text-ink min-h-screen">
      {children}
    </div>
  );
}
