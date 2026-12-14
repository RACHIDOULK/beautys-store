"use client";

import React, { useState } from "react";
import Link from "next/link";
import AdminSidebar from "@/components/AdminSidebar";

interface RoleMatrix {
  id: string;
  name: string;
  description: string;
  membersCount: number;
  permissions: {
    orders: boolean;
    products: boolean;
    discounts: boolean;
    analytics: boolean;
    team: boolean;
  };
}

const INITIAL_ROLES: RoleMatrix[] = [
  {
    id: "r-owner",
    name: "Owner",
    description: "Full access to store operations, billing, and team settings.",
    membersCount: 1,
    permissions: {
      orders: true,
      products: true,
      discounts: true,
      analytics: true,
      team: true,
    },
  },
  {
    id: "r-manager",
    name: "Store Manager",
    description: "Manage orders, products, inventory, and customer returns.",
    membersCount: 1,
    permissions: {
      orders: true,
      products: true,
      discounts: true,
      analytics: true,
      team: false,
    },
  },
  {
    id: "r-fulfillment",
    name: "Fulfillment",
    description: "Prepare parcels, update shipments, and handle COD delivery.",
    membersCount: 2,
    permissions: {
      orders: true,
      products: false,
      discounts: false,
      analytics: false,
      team: false,
    },
  },
  {
    id: "r-marketing",
    name: "Marketing",
    description: "Run campaigns, coupons, gift cards, and email sequences.",
    membersCount: 1,
    permissions: {
      orders: false,
      products: true,
      discounts: true,
      analytics: true,
      team: false,
    },
  },
];

export default function AdminRolesPermissionsPage() {
  const [roles, setRoles] = useState<RoleMatrix[]>(INITIAL_ROLES);
  const [savedNotice, setSavedNotice] = useState(false);

  const togglePerm = (
    roleId: string,
    key: keyof RoleMatrix["permissions"]
  ) => {
    setSavedNotice(false);
    setRoles((prev) =>
      prev.map((r) =>
        r.id === roleId
          ? {
              ...r,
              permissions: { ...r.permissions, [key]: !r.permissions[key] },
            }
          : r
      )
    );
  };

  return (
    <div className="min-h-screen w-full bg-[#F7F8FA] text-slate-900 flex">
      <div className="hidden lg:block">
        <AdminSidebar />
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">
            Access Control Matrix
          </span>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <span>🛍️</span>
            <span>Beautys Store</span>
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Roles &amp; Permissions
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Configure granular permissions for each role on Beautys.ma.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSavedNotice(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer self-start sm:self-auto"
            >
              <span>{savedNotice ? "✓ Saved" : "Save permissions"}</span>
            </button>
          </div>

          <section className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5">
            <div className="overflow-x-auto border border-slate-200/70 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-3 text-center">Orders</th>
                    <th className="py-3 px-3 text-center">Products</th>
                    <th className="py-3 px-3 text-center">Discounts</th>
                    <th className="py-3 px-3 text-center">Analytics</th>
                    <th className="py-3 px-4 text-center">Team</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {roles.map((role) => (
                    <tr key={role.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900">{role.name}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {role.description}
                        </p>
                      </td>
                      {(
                        [
                          "orders",
                          "products",
                          "discounts",
                          "analytics",
                          "team",
                        ] as const
                      ).map((key) => {
                        const checked = role.permissions[key];
                        return (
                          <td key={key} className="py-3.5 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePerm(role.id, key)}
                              className="w-4 h-4 rounded border-slate-300 accent-[#111827] cursor-pointer"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
