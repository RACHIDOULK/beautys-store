"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AdminLogoutPage() {
  const router = useRouter();

  const handleConfirmLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      // Continue clearing the server session even if the client session expired.
    }

    try {
      await fetch("/api/admin/session", { method: "DELETE", cache: "no-store" });
    } catch {
      // The proxy will still reject this session when its signed cookie expires.
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F7F8FA] text-slate-900 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200/80 rounded-xl max-w-sm w-full p-6 text-center space-y-4">
        <div className="w-11 h-11 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-base mx-auto">
          ↪
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-900">Sign out</h1>
          <p className="text-xs text-slate-500 mt-1">
            Are you sure you want to leave the Beautys.ma admin panel?
          </p>
        </div>

        <div className="flex items-center justify-center gap-2.5 pt-2">
          <Link
            href="/admin"
            className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Stay in dashboard
          </Link>
          <button
            type="button"
            onClick={handleConfirmLogout}
            className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
