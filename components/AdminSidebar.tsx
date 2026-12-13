"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

type NavItem = {
  label: string;
  href: string;
};

const GENERAL_ITEMS: NavItem[] = [
  { label: "Orders", href: "/admin/orders" },
  { label: "Products", href: "/admin/products" },
  { label: "Categories", href: "/admin/categories" },
  { label: "Inventory", href: "/admin/inventory" },
  { label: "Customers", href: "/admin/customers" },
  { label: "Reviews", href: "/admin/reviews" },
  { label: "Discounts", href: "/admin/discounts" },
  { label: "Payments", href: "/admin/payments" },
  { label: "Analytics", href: "/admin/analytics" },
];

const OPERATIONS_ITEMS: NavItem[] = [
  { label: "Shipments", href: "/admin/shipments" },
  { label: "Returns", href: "/admin/returns" },
  { label: "Abandoned Carts", href: "/admin/abandoned-carts" },
  { label: "Gift Cards", href: "/admin/gift-cards" },
];

const MARKETING_ITEMS: NavItem[] = [
  { label: "Campaigns", href: "/admin/campaigns" },
  { label: "Coupons", href: "/admin/coupons" },
  { label: "Email Marketing", href: "/admin/email-marketing" },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [logoutError, setLogoutError] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLogoutError("");
    setIsLoggingOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setLogoutError(error.message);
        return;
      }
      router.push("/");
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : "La déconnexion a échoué.",
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  const renderGroup = (title: string, items: NavItem[]) => (
    <div className="space-y-1.5">
      <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {title}
      </p>
      <nav className="space-y-0.5">
        {items.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                isActive
                  ? "bg-[#232638] text-white"
                  : "text-slate-400 hover:bg-slate-900 hover:text-white"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );

  return (
    <aside className="flex min-h-screen w-64 shrink-0 flex-col justify-between bg-[#0B0F19] p-4 text-slate-300">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2 py-1">
          <Link href="/admin/orders" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] text-sm font-bold text-white">
              B
            </span>
            <span className="text-base font-bold tracking-tight text-white">
              Beautys
            </span>
          </Link>
          <span
            aria-hidden="true"
            className="flex h-6 w-6 items-center justify-center rounded border border-slate-700 text-xs text-slate-400"
          >
            ⇤
          </span>
        </div>

        {renderGroup("General", GENERAL_ITEMS)}
        {renderGroup("Operations", OPERATIONS_ITEMS)}
        {renderGroup("Marketing", MARKETING_ITEMS)}
      </div>

      <div className="mt-6 space-y-3 border-t border-slate-800/80 pt-6">
        <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Management
        </p>
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#161926] px-3 py-2.5 transition-colors hover:border-slate-700"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-xs font-bold text-amber-300">
            S
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xs font-bold text-white">
              Beautys Store
            </span>
            <span className="block truncate text-[11px] text-slate-400">
              beautys.ma
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => void handleLogout()}
          disabled={isLoggingOut}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-400 transition-colors hover:bg-slate-900 hover:text-white"
        >
          <span aria-hidden="true">↪</span>
          <span>{isLoggingOut ? "Logging out..." : "Logout"}</span>
        </button>
        {logoutError && (
          <p role="alert" className="px-3 text-xs text-red-300">
            {logoutError}
          </p>
        )}
      </div>
    </aside>
  );
}
