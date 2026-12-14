"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  ShoppingBag,
  Package,
  Layers,
  Warehouse,
  Users,
  Star,
  Percent,
  CreditCard,
  BarChart2,
  Truck,
  Undo2,
  ShoppingCart,
  Gift,
  Megaphone,
  Ticket,
  Mail,
  UserCog,
  ShieldCheck,
  History,
  Settings,
  Plug,
  Bell,
  LifeBuoy,
  Store,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string | number;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const SIDEBAR_SECTIONS: NavSection[] = [
  {
    title: "GENERAL",
    items: [
      {
        label: "Dashboard",
        href: "/admin",
        icon: LayoutGrid,
      },
      {
        label: "Orders",
        href: "/admin/orders",
        icon: ShoppingBag,
        badge: 8,
      },
      {
        label: "Products",
        href: "/admin/products",
        icon: Package,
      },
      {
        label: "Categories",
        href: "/admin/categories",
        icon: Layers,
      },
      {
        label: "Inventory",
        href: "/admin/inventory",
        icon: Warehouse,
      },
      {
        label: "Customers",
        href: "/admin/customers",
        icon: Users,
      },
      {
        label: "Reviews",
        href: "/admin/reviews",
        icon: Star,
        badge: 12,
      },
      {
        label: "Discounts",
        href: "/admin/discounts",
        icon: Percent,
      },
      {
        label: "Payments",
        href: "/admin/payments",
        icon: CreditCard,
      },
      {
        label: "Analytics",
        href: "/admin/analytics",
        icon: BarChart2,
      },
    ],
  },
  {
    title: "OPERATIONS",
    items: [
      {
        label: "Shipments",
        href: "/admin/shipments",
        icon: Truck,
      },
      {
        label: "Returns",
        href: "/admin/returns",
        icon: Undo2,
      },
      {
        label: "Abandoned Carts",
        href: "/admin/abandoned-carts",
        icon: ShoppingCart,
      },
      {
        label: "Gift Cards",
        href: "/admin/gift-cards",
        icon: Gift,
      },
    ],
  },
  {
    title: "MARKETING",
    items: [
      {
        label: "Campaigns",
        href: "/admin/campaigns",
        icon: Megaphone,
      },
      {
        label: "Coupons",
        href: "/admin/coupons",
        icon: Ticket,
      },
      {
        label: "Email Marketing",
        href: "/admin/email-marketing",
        icon: Mail,
      },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      {
        label: "Team Members",
        href: "/admin/team-members",
        icon: UserCog,
      },
      {
        label: "Roles & Permissions",
        href: "/admin/roles-permissions",
        icon: ShieldCheck,
      },
      {
        label: "Activity Logs",
        href: "/admin/activity-logs",
        icon: History,
      },
    ],
  },
  {
    title: "ACCOUNT",
    items: [
      {
        label: "Settings",
        href: "/admin/settings",
        icon: Settings,
      },
      {
        label: "Integrations",
        href: "/admin/integrations",
        icon: Plug,
      },
      {
        label: "Notifications",
        href: "/admin/notifications",
        icon: Bell,
      },
      {
        label: "Help & Support",
        href: "/admin/help-support",
        icon: LifeBuoy,
      },
    ],
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const isItemActive = (href: string) => {
    if (href === "/admin") {
      return pathname === "/admin";
    }
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  return (
    <aside
      className={`${
        collapsed ? "w-[74px]" : "w-[248px]"
      } shrink-0 bg-[#111214] text-[#9CA3AF] min-h-screen flex flex-col justify-between border-r border-white/[0.06] select-none transition-all duration-200`}
    >
      {/* الجزء العلوي + الأقسام */}
      <div className="flex flex-col min-h-0 flex-1">
        {/* رأس الشريط الجانبي (الشعار + زر الطي) */}
        <div className="px-4 pt-4 pb-3 flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#4F46E5] text-white flex items-center justify-center shrink-0 shadow-xs">
              <ShoppingBag size={16} strokeWidth={2} />
            </div>
            {!collapsed && (
              <span className="text-[15px] font-bold text-white tracking-tight truncate">
                Beautys
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            className="w-7 h-7 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen size={15} strokeWidth={1.75} />
            ) : (
              <PanelLeftClose size={15} strokeWidth={1.75} />
            )}
          </button>
        </div>

        {/* قائمة الأقسام */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-5">
          {SIDEBAR_SECTIONS.map((section) => (
            <div key={section.title} className="space-y-1">
              {!collapsed && (
                <p className="px-2.5 pb-1 text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
                  {section.title}
                </p>
              )}

              <ul className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(item.href);

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        title={collapsed ? item.label : undefined}
                        className={`group flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                          active
                            ? "bg-[#222428] text-white font-semibold"
                            : "text-[#A1A1AA] hover:text-white hover:bg-white/[0.04]"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon
                            size={16}
                            strokeWidth={1.75}
                            className={`shrink-0 transition-colors ${
                              active
                                ? "text-white"
                                : "text-zinc-400 group-hover:text-zinc-200"
                            }`}
                          />
                          {!collapsed && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </div>

                        {!collapsed && item.badge !== undefined && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold italic bg-[#26282D] text-zinc-300 leading-none">
                            {item.badge}
                          </span>
                        )}

                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      {/* الجزء السفلي: بطاقة المتجر + Logout */}
      <div className="p-3 border-t border-white/[0.06] space-y-2">
        <Link
          href="/"
          className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#1A1C20] hover:bg-[#222429] border border-white/[0.05] transition-colors"
        >
          <div className="w-8 h-8 rounded-lg bg-[#25272C] text-zinc-200 flex items-center justify-center shrink-0">
            <Store size={15} strokeWidth={1.75} />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                Beautys Store
              </p>
              <p className="text-[11px] text-zinc-500 truncate">beautys.ma</p>
            </div>
          )}
        </Link>

        <Link
          href="/admin/logout"
          className="flex items-center gap-3 px-2.5 py-2 rounded-lg text-[13px] font-medium text-[#A1A1AA] hover:text-white hover:bg-white/[0.04] transition-colors"
        >
          <LogOut size={16} strokeWidth={1.75} className="text-zinc-400 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </Link>
      </div>
    </aside>
  );
}
