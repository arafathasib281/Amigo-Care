"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui";

const typeStyles: Record<string, string> = {
  DISPATCHED: "bg-amber-400",
  ARRIVED: "bg-teal-500",
  DELIVERED: "bg-sage-500",
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((d) => {
        setNotifications(d.notifications ?? []);
        (d.notifications ?? []).forEach((n: any) => {
          if (!n.is_read) fetch(`/api/notifications/${n.id}/read`, { method: "POST" });
        });
      });
  }, []);

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-ink">Notifications</h1>
        <p className="text-sm text-slate-650">Dispatches, RFID arrivals, and confirmed deliveries.</p>
      </div>

      <Card className="divide-y divide-teal-900/5">
        {notifications.length === 0 && (
          <p className="p-6 text-sm text-slate-650">Nothing here yet.</p>
        )}
        {notifications.map((n) => (
          <div key={n.id} className="flex items-start gap-3 px-6 py-4">
            <span
              className={`mt-1.5 h-2 w-2 flex-none rounded-full ${
                typeStyles[n.type] ?? "bg-slate-650"
              }`}
            />
            <div>
              <p className="text-sm text-ink">{n.message}</p>
              <p className="mt-0.5 text-xs text-slate-650/70">
                {new Date(n.created_at).toLocaleString()}
              </p>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}
