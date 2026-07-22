"use client";

import { useEffect, useState } from "react";
import { Card, StatusPill } from "@/components/ui";

export default function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/deliveries")
      .then((r) => r.json())
      .then((d) => setDeliveries(d.deliveries ?? []));
  }, []);

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-ink">Deliveries</h1>
        <p className="text-sm text-slate-650">Every trip Amigo has made, newest first.</p>
      </div>

      <Card className="divide-y divide-teal-900/5">
        {deliveries.length === 0 && <p className="p-6 text-sm text-slate-650">No deliveries yet.</p>}
        {deliveries.map((d) => (
          <div key={d.id} className="flex items-center justify-between px-6 py-4">
            <div>
              <p className="text-sm font-medium text-ink">
                {d.patient_name}{" "}
                <span className="font-normal text-slate-650">· {d.bed_label ?? "—"}</span>
              </p>
              <p className="text-xs text-slate-650">
                Requested by {d.requested_by ?? "system"} ·{" "}
                {new Date(d.requested_at).toLocaleString()}
              </p>
            </div>
            <StatusPill status={d.status} />
          </div>
        ))}
      </Card>
    </div>
  );
}
