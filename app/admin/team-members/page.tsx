"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import AdminSidebar from "@/components/AdminSidebar";

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "Owner" | "Store Manager" | "Fulfillment" | "Marketing";
  lastActive: string;
  status: "active" | "invited";
}

const INITIAL_MEMBERS: TeamMember[] = [
  {
    id: "tm-1",
    name: "Rachid Oulkadi",
    email: "rachid@beautys.ma",
    role: "Owner",
    lastActive: "Online now",
    status: "active",
  },
  {
    id: "tm-2",
    name: "Salma El Mansouri",
    email: "salma@beautys.ma",
    role: "Store Manager",
    lastActive: "18 mins ago",
    status: "active",
  },
  {
    id: "tm-3",
    name: "Youssef Benali",
    email: "youssef@beautys.ma",
    role: "Fulfillment",
    lastActive: "2 hours ago",
    status: "active",
  },
  {
    id: "tm-4",
    name: "Kenza Berrada",
    email: "kenza@beautys.ma",
    role: "Marketing",
    lastActive: "Yesterday",
    status: "active",
  },
  {
    id: "tm-5",
    name: "Nadia Alaoui",
    email: "nadia@beautys.ma",
    role: "Fulfillment",
    lastActive: "Pending invite",
    status: "invited",
  },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export default function AdminTeamMembersPage() {
  const [members, setMembers] = useState<TeamMember[]>(INITIAL_MEMBERS);
  const [search, setSearch] = useState("");
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] =
    useState<TeamMember["role"]>("Store Manager");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
    );
  }, [members, search]);

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) return;
    setMembers((prev) => [
      {
        id: `tm-${Date.now()}`,
        name: inviteName.trim(),
        email: inviteEmail.trim(),
        role: inviteRole,
        lastActive: "Pending invite",
        status: "invited",
      },
      ...prev,
    ]);
    setInviteName("");
    setInviteEmail("");
    setInviteRole("Store Manager");
    setIsInviteOpen(false);
  };

  return (
    <div className="min-h-screen w-full bg-[#F7F8FA] text-slate-900 flex">
      <div className="hidden lg:block">
        <AdminSidebar />
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-slate-100/90 border border-slate-200/60 rounded-lg px-3 py-1.5 w-full max-w-xs">
            <span className="text-xs text-slate-400">🔍</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search team members..."
              className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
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
                Team Members
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Manage staff access and roles across Beautys.ma.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsInviteOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer self-start sm:self-auto"
            >
              <span>+</span>
              <span>Invite member</span>
            </button>
          </div>

          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Total members</p>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {members.length}
              </p>
            </div>
            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Active seats</p>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {members.filter((m) => m.status === "active").length}
              </p>
            </div>
            <div className="bg-white border border-slate-200/80 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">
                Pending invites
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {members.filter((m) => m.status === "invited").length}
              </p>
            </div>
          </section>

          <section className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="overflow-x-auto border border-slate-200/70 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Member</th>
                    <th className="py-3 px-3">Role</th>
                    <th className="py-3 px-3">Last active</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filtered.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-bold text-[11px] flex items-center justify-center shrink-0">
                            {getInitials(m.name)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">
                              {m.name}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {m.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 font-medium text-slate-700">
                        {m.role}
                      </td>
                      <td className="py-3.5 px-3 text-slate-500">
                        {m.lastActive}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            m.status === "active"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              m.status === "active"
                                ? "bg-emerald-500"
                                : "bg-amber-500"
                            }`}
                          />
                          {m.status === "active" ? "Active" : "Invited"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      {isInviteOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleInvite}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                Invite team member
              </h2>
              <button
                type="button"
                onClick={() => setIsInviteOpen(false)}
                className="text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Email address
                </label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Role
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) =>
                    setInviteRole(e.target.value as TeamMember["role"])
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white"
                >
                  <option value="Store Manager">Store Manager</option>
                  <option value="Fulfillment">Fulfillment</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Owner">Owner</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsInviteOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold cursor-pointer"
              >
                Send invite
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
