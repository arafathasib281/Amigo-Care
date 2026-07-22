"use client";

import { useEffect, useState } from "react";
import { Card, StatusPill } from "@/components/ui";

export default function PatientHistoryPage() {
  const [deliveries, setDeliveries] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/deliveries").then((r) => r.json()).then((d) => setDeliveries(d.deliveries ?? []));
  }, []);

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-ink">Delivery history</h1>
      <p className="mt-1 text-sm text-slate-650">Every time Amigo has brought you medicine.</p>

      <Card className="mt-6 divide-y divide-teal-900/5">
        {deliveries.length === 0 && (
          <p className="p-6 text-sm text-slate-650">No deliveries yet.</p>
        )}
        {deliveries.map((d) => (
          <div key={d.id} className="flex items-center justify-between px-6 py-4">
            <div>
              <p className="text-sm text-ink">{d.bed_label ?? "Your bed"}</p>
              <p className="text-xs text-slate-650">
                Requested {new Date(d.requested_at).toLocaleString()}
              </p>
            </div>
            <StatusPill status={d.status} />
          </div>
        ))}
      </Card>
    </div>
  );
}
