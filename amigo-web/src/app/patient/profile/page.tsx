"use client";

import { useEffect, useState } from "react";
import { Button, Card, Field, inputClass } from "@/components/ui";

export default function PatientProfilePage() {
  const [session, setSession] = useState<any>(null);
  const [patient, setPatient] = useState<any>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/session")
      .then((r) => r.json())
      .then((d) => {
        setSession(d.session);
        if (d.session) {
          fetch(`/api/patients/${d.session.sub}`)
            .then((r) => r.json())
            .then((pd) => setPatient(pd.patient));
        }
      });
  }, []);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const res = await fetch("/api/patient/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error);
      return;
    }
    setMessage("Password updated.");
    setCurrentPassword("");
    setNewPassword("");
  }

  if (!patient) return <p className="text-sm text-slate-650">Loading…</p>;

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-ink">Profile</h1>

      <Card className="mt-6 p-6">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-650/70">Your details</p>
        <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-slate-650/70">Patient ID</p>
            <p className="font-mono text-ink">{patient.patient_code}</p>
          </div>
          <div>
            <p className="text-slate-650/70">Name</p>
            <p className="text-ink">{patient.name}</p>
          </div>
          <div>
            <p className="text-slate-650/70">Bed</p>
            <p className="text-ink">{patient.bed_label ?? "Not assigned"}</p>
          </div>
          <div>
            <p className="text-slate-650/70">Ward</p>
            <p className="text-ink">{patient.ward ?? "—"}</p>
          </div>
        </div>
      </Card>

      <Card className="mt-6 p-6">
        <p className="mb-4 text-xs font-medium uppercase tracking-wide text-slate-650/70">
          Change password
        </p>
        <form onSubmit={changePassword} className="space-y-4">
          <Field label="Current password">
            <input
              type="password"
              className={inputClass}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </Field>
          <Field label="New password">
            <input
              type="password"
              className={inputClass}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </Field>
          {error && <p className="text-sm text-coral-500">{error}</p>}
          {message && <p className="text-sm text-teal-600">{message}</p>}
          <Button type="submit">Update password</Button>
        </form>
      </Card>
    </div>
  );
}
