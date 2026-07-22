"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Button, Card, StatusPill } from "@/components/ui";

type Robot = {
  status: string;
  battery: number;
  current_location: string;
  active_delivery_id: number | null;
};
type ActiveDelivery = { id: number; patient_name: string; bed_label: string } | null;
type Schedule = {
  id: number;
  patient_id: number;
  patient_name: string;
  patient_code: string;
  medicine_name: string;
  dosage: string;
  time_of_day: string;
};
type Notification = {
  id: number;
  type: string;
  message: string;
  created_at: string;
  is_read: number;
};

export default function StaffDashboard() {
  const [robot, setRobot] = useState<Robot | null>(null);
  const [activeDelivery, setActiveDelivery] = useState<ActiveDelivery>(null);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [patientCount, setPatientCount] = useState(0);
  const [deliveredToday, setDeliveredToday] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [robotRes, schedRes, notifRes, patientsRes, deliveriesRes] = await Promise.all([
      fetch("/api/robot/status").then((r) => r.json()),
      fetch("/api/schedules").then((r) => r.json()),
      fetch("/api/notifications").then((r) => r.json()),
      fetch("/api/patients").then((r) => r.json()),
      fetch("/api/deliveries").then((r) => r.json()),
    ]);
    setRobot(robotRes.robot);
    setActiveDelivery(robotRes.activeDelivery);
    setSchedules(schedRes.schedules ?? []);
    setNotifications((notifRes.notifications ?? []).slice(0, 6));
    setPatientCount((patientsRes.patients ?? []).length);
    const today = new Date().toISOString().slice(0, 10);
    setDeliveredToday(
      (deliveriesRes.deliveries ?? []).filter(
        (d: any) => d.status === "DELIVERED" && d.delivered_at?.slice(0, 10) === today
      ).length
    );
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  async function dispatch(scheduleId: number, patientId: number) {
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/deliveries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scheduleId, patientId }),
    });
    const data = await res.json();
    if (!res.ok) setMessage(data.error);
    await load();
    setBusy(false);
  }

  async function simulateScan() {
    if (!activeDelivery) return;
    setBusy(true);
    setMessage(null);
    // Look up which bed the active delivery is heading to, then read its RFID tag —
    // this call is identical to what the physical robot's Wi-Fi module will POST.
    const bedsRes = await fetch("/api/beds").then((r) => r.json());
    const bed = (bedsRes.beds ?? []).find((b: any) => b.bed_label === activeDelivery.bed_label);
    if (!bed) {
      setMessage("Couldn't find that bed's RFID tag.");
      setBusy(false);
      return;
    }
    const res = await fetch("/api/robot/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tagUid: bed.rfid_tag_uid }),
    });
    const data = await res.json();
    if (!res.ok) setMessage(data.error);
    await load();
    setBusy(false);
  }

  async function confirmDelivered() {
    if (!activeDelivery) return;
    setBusy(true);
    setMessage(null);
    const res = await fetch(`/api/deliveries/${activeDelivery.id}/deliver`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) setMessage(data.error);
    await load();
    setBusy(false);
  }

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Ward overview</h1>
          <p className="text-sm text-slate-650">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="text-xs font-medium text-slate-650">Active patients</p>
          <p className="mt-1.5 font-display text-3xl font-semibold text-ink">{patientCount}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-slate-650">Delivered today</p>
          <p className="mt-1.5 font-display text-3xl font-semibold text-ink">{deliveredToday}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-slate-650">Unread alerts</p>
          <p className="mt-1.5 font-display text-3xl font-semibold text-ink">
            {notifications.filter((n) => !n.is_read).length}
          </p>
        </Card>
      </div>

      {/* Robot live status */}
      <Card className="mt-6 p-6">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-650/70">
            Amigo — live status
          </p>
          {robot && <StatusPill status={robot.status} />}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div>
            <p className="font-display text-xl font-semibold text-ink">
              {robot?.current_location ?? "—"}
            </p>
            {activeDelivery && (
              <p className="mt-1 text-sm text-slate-650">
                Carrying medicine for{" "}
                <span className="font-medium text-ink">{activeDelivery.patient_name}</span> ·{" "}
                {activeDelivery.bed_label}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-650/70">Battery</p>
            <p className="font-mono text-sm font-medium text-ink">{robot?.battery ?? "—"}%</p>
          </div>
        </div>

        <div className="mt-5 h-px w-full track-rule" />

        <div className="mt-5 flex items-center gap-3">
          {robot?.status === "DELIVERING" && (
            <Button onClick={simulateScan} disabled={busy}>
              Simulate RFID scan at bed
            </Button>
          )}
          {robot?.status === "ARRIVED" && (
            <Button onClick={confirmDelivered} disabled={busy}>
              Confirm handoff to nurse
            </Button>
          )}
          {robot?.status === "IDLE" && (
            <p className="text-sm text-slate-650">
              Amigo is docked and ready. Dispatch a scheduled dose below.
            </p>
          )}
        </div>
        {message && <p className="mt-3 text-sm text-coral-500">{message}</p>}
      </Card>

      <div className="mt-6 grid grid-cols-2 gap-6">
        {/* Quick dispatch */}
        <Card className="p-6">
          <p className="mb-4 text-xs font-medium uppercase tracking-wide text-slate-650/70">
            Scheduled doses
          </p>
          <div className="space-y-3">
            {schedules.length === 0 && (
              <p className="text-sm text-slate-650">No active schedules yet.</p>
            )}
            {schedules.slice(0, 5).map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {s.patient_name} · {s.medicine_name}
                  </p>
                  <p className="text-xs text-slate-650">
                    {s.time_of_day} · {s.dosage}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busy || robot?.status !== "IDLE"}
                  onClick={() => dispatch(s.id, s.patient_id)}
                >
                  Send Amigo
                </Button>
              </div>
            ))}
          </div>
          <Link
            href="/staff/patients"
            className="mt-4 inline-block text-xs font-medium text-teal-600 hover:underline"
          >
            Manage schedules →
          </Link>
        </Card>

        {/* Notifications */}
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-650/70">
              Recent activity
            </p>
            <Link href="/staff/notifications" className="text-xs font-medium text-teal-600 hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {notifications.length === 0 && (
              <p className="text-sm text-slate-650">Nothing yet today.</p>
            )}
            {notifications.map((n) => (
              <div key={n.id} className="flex gap-2.5 text-sm">
                <span
                  className={`mt-1.5 h-1.5 w-1.5 flex-none rounded-full ${
                    n.is_read ? "bg-slate-650/30" : "bg-amber-400"
                  }`}
                />
                <p className="text-slate-650">{n.message}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
