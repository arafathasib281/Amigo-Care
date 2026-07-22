"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Brand } from "@/components/Logo";

const links = [
  { href: "/staff/dashboard", label: "Dashboard" },
  { href: "/staff/patients", label: "Patients & beds" },
  { href: "/staff/deliveries", label: "Deliveries" },
  { href: "/staff/notifications", label: "Notifications" },
];

export function StaffNav({ name }: { name: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <aside className="flex h-screen w-64 flex-none flex-col border-r border-teal-900/5 bg-white px-5 py-6">
      <Link href="/staff/dashboard">
        <Brand size="h-8 w-8" textClass="text-lg" />
      </Link>
      <nav className="mt-10 flex flex-1 flex-col gap-1">
        {links.map((link) => {
          const active = pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-teal-50 text-teal-700"
                  : "text-slate-650 hover:bg-mist hover:text-ink"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-teal-900/5 pt-4">
        <p className="truncate text-sm font-medium text-ink">{name}</p>
        <p className="text-xs text-slate-650/70">Hospital staff</p>
        <button
          onClick={logout}
          className="mt-3 text-xs font-medium text-coral-500 hover:underline"
        >
          Log out
        </button>
      </div>
    </aside>
  );
}
