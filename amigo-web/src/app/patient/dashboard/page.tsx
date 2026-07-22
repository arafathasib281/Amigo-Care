"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui";

export default function PatientDashboard() {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [session, setSession] = useState<any>(null);

  useEffect(() => {
    fetch("/api/session").then((r) => r.json()).then((d) => setSession(d.session));
    fetch("/api/schedules").then((r) => r.json()).then((d) => setSchedules(d.schedules ?? []));
    fetch("/api/deliveries").then((r) => r.json()).then((d) => setDeliveries(d.deliveries ?? []));
    fetch("/api/notifications").then((r) => r.json()).then((d) => setNotifications(d.notifications ?? []));
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const deliveredScheduleIds = new Set(
    deliveries
      .filter((d) => d.status === "DELIVERED" && d.delivered_at?.slice(0, 10) === today)
      .map((d) => d.schedule_id)
  );

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold text-ink">
        Hi {session?.name?.split(" ")[0] ?? "there"} 👋
      </h1>
      <p className="mt-1 text-base text-slate-650">Here's your medicine schedule for today.</p>

      <div className="mt-8 space-y-4">
        {schedules.length === 0 && (
          <Card className="p-6 text-base text-slate-650">
            No medicine has been scheduled for you yet — check with your nurse.
          </Card>
        )}
        {schedules.map((s) => {
          const delivered = deliveredScheduleIds.has(s.id);
          return (
            <Card
              key={s.id}
              className={`flex items-center justify-between p-6 ${
                delivered ? "bg-teal-50/50" : ""
              }`}
            >
              <div>
                <p className="font-display text-lg font-semibold text-ink">{s.medicine_name}</p>
                <p className="text-base text-slate-650">
                  {s.dosage} · {s.frequency}
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-lg font-medium text-ink">{s.time_of_day}</p>
                <p
                  className={`mt-1 text-sm font-medium ${
                    delivered ? "text-teal-600" : "text-amber-500"
                  }`}
                >
                  {delivered ? "Delivered today" : "Upcoming"}
                </p>
              </div>
            </Card>
          );
        })}
      </div>

      {notifications.length > 0 && (
        <div className="mt-10">
          <p className="mb-3 text-sm font-medium uppercase tracking-wide text-slate-650/70">
            Recent updates
          </p>
          <Card className="divide-y divide-teal-900/5">
            {notifications.slice(0, 5).map((n: any) => (
              <div key={n.id} className="px-6 py-4">
                <p className="text-base text-ink">{n.message}</p>
                <p className="mt-1 text-xs text-slate-650/70">
                  {new Date(n.created_at).toLocaleString()}
                </p>
              </div>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
}
