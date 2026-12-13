import Link from "next/link";
import type { ReactNode } from "react";
import AdminSidebar from "@/components/AdminSidebar";

type AdminPageShellProps = {
  title: string;
  subtitle: string;
  actionLabel?: string;
  actionHref?: string;
  children: ReactNode;
};

export default function AdminPageShell({
  title,
  subtitle,
  actionLabel,
  actionHref,
  children,
}: AdminPageShellProps) {
  return (
    <div className="flex min-h-screen w-full bg-[#F6F7FB] text-slate-900">
      <div className="hidden lg:block">
        <AdminSidebar />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8">
          <label className="flex w-full max-w-sm items-center gap-2 rounded-lg bg-slate-100 px-3.5 py-2">
            <span aria-hidden="true" className="text-xs text-slate-400">
              🔍
            </span>
            <input
              type="search"
              placeholder="Search anything..."
              aria-label="Search"
              className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </label>
          <div className="flex items-center gap-2.5">
            <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
              Beautys Store
            </span>
            {actionLabel && actionHref && (
              <Link
                href={actionHref}
                className="rounded-lg bg-[#111827] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
              >
                {actionLabel}
              </Link>
            )}
          </div>
        </header>
        <main className="space-y-6 p-4 sm:p-6 lg:p-8">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {title}
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              {subtitle}
            </p>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
