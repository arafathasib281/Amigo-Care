"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { Button, Card, Field, inputClass, StatusPill } from "@/components/ui";

export default function PatientDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [patient, setPatient] = useState<any>(null);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [medicines, setMedicines] = useState<any[]>([]);
  const [beds, setBeds] = useState<any[]>([]);
  const [showScheduleForm, setShowScheduleForm] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({ medicineId: "", timeOfDay: "08:00", frequency: "Daily" });
  const [newMed, setNewMed] = useState({ name: "", dosage: "" });
  const [addingMed, setAddingMed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [pRes, mRes, bRes] = await Promise.all([
      fetch(`/api/patients/${id}`).then((r) => r.json()),
      fetch("/api/medicines").then((r) => r.json()),
      fetch("/api/beds").then((r) => r.json()),
    ]);
    setPatient(pRes.patient);
    setSchedules(pRes.schedules ?? []);
    setDeliveries(pRes.deliveries ?? []);
    setMedicines(mRes.medicines ?? []);
    setBeds(bRes.beds ?? []);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function updateBed(bedId: string) {
    setError(null);
    const res = await fetch(`/api/patients/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bedId: bedId || null }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error);
    load();
  }

  async function addSchedule(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/schedules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patientId: Number(id),
        medicineId: Number(scheduleForm.medicineId),
        timeOfDay: scheduleForm.timeOfDay,
        frequency: scheduleForm.frequency,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error);
      return;
    }
    setShowScheduleForm(false);
    setScheduleForm({ medicineId: "", timeOfDay: "08:00", frequency: "Daily" });
    load();
  }

  async function addMedicine(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/medicines", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newMed),
    });
    const data = await res.json();
    if (res.ok) {
      setMedicines((m) => [...m, data.medicine]);
      setScheduleForm((f) => ({ ...f, medicineId: String(data.medicine.id) }));
      setNewMed({ name: "", dosage: "" });
      setAddingMed(false);
    }
  }

  if (!patient) return <p className="text-sm text-slate-650">Loading…</p>;

  const availableBeds = beds.filter((b: any) => !b.patient_id || b.id === patient.bed_id);

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs font-medium text-teal-600">{patient.patient_code}</p>
        <h1 className="font-display text-2xl font-semibold text-ink">{patient.name}</h1>
        <p className="text-sm text-slate-650">
          {patient.age ? `${patient.age} yrs` : "Age n/a"} · {patient.gender ?? "—"} ·{" "}
          {patient.condition_notes || "No condition notes"}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <Card className="col-span-1 p-5">
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-slate-650/70">
            Bed & RFID tag
          </p>
          <select
            className={inputClass}
            value={patient.bed_id ?? ""}
            onChange={(e) => updateBed(e.target.value)}
          >
            <option value="">Unassigned</option>
            {availableBeds.map((b: any) => (
              <option key={b.id} value={b.id}>
                {b.bed_label} — {b.ward}
              </option>
            ))}
          </select>
          {patient.rfid_tag_uid && (
            <p className="mt-2 font-mono text-xs text-slate-650">Tag: {patient.rfid_tag_uid}</p>
          )}
          {error && <p className="mt-2 text-xs text-coral-500">{error}</p>}
        </Card>

        <Card className="col-span-2 p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-650/70">
              Medicine schedule
            </p>
            <Button size="sm" variant="secondary" onClick={() => setShowScheduleForm((v) => !v)}>
              {showScheduleForm ? "Cancel" : "Add schedule"}
            </Button>
          </div>

          {showScheduleForm && (
            <form onSubmit={addSchedule} className="mt-4 space-y-3 rounded-lg bg-mist p-4">
              {!addingMed ? (
                <Field label="Medicine">
                  <div className="flex gap-2">
                    <select
                      required
                      className={inputClass}
                      value={scheduleForm.medicineId}
                      onChange={(e) => setScheduleForm({ ...scheduleForm, medicineId: e.target.value })}
                    >
                      <option value="">Select medicine…</option>
                      {medicines.map((m: any) => (
                        <option key={m.id} value={m.id}>
                          {m.name} {m.dosage ? `(${m.dosage})` : ""}
                        </option>
                      ))}
                    </select>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setAddingMed(true)}>
                      + New
                    </Button>
                  </div>
                </Field>
              ) : (
                <div className="flex items-end gap-2">
                  <Field label="New medicine name">
                    <input
                      className={inputClass}
                      value={newMed.name}
                      onChange={(e) => setNewMed({ ...newMed, name: e.target.value })}
                      placeholder="Ibuprofen"
                    />
                  </Field>
                  <Field label="Dosage">
                    <input
                      className={inputClass}
                      value={newMed.dosage}
                      onChange={(e) => setNewMed({ ...newMed, dosage: e.target.value })}
                      placeholder="200mg"
                    />
                  </Field>
                  <Button type="button" size="sm" onClick={addMedicine}>
                    Save
                  </Button>
                </div>
              )}
              <div className="flex gap-3">
                <Field label="Time of day">
                  <input
                    type="time"
                    className={inputClass}
                    value={scheduleForm.timeOfDay}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, timeOfDay: e.target.value })}
                  />
                </Field>
                <Field label="Frequency">
                  <select
                    className={inputClass}
                    value={scheduleForm.frequency}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, frequency: e.target.value })}
                  >
                    <option>Daily</option>
                    <option>Twice daily</option>
                    <option>Weekly</option>
                    <option>As needed</option>
                  </select>
                </Field>
              </div>
              <Button type="submit" size="sm">Save schedule</Button>
            </form>
          )}

          <div className="mt-4 divide-y divide-teal-900/5">
            {schedules.length === 0 && (
              <p className="py-3 text-sm text-slate-650">No medicine scheduled yet.</p>
            )}
            {schedules.map((s: any) => (
              <div key={s.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium text-ink">{s.medicine_name}</p>
                  <p className="text-xs text-slate-650">
                    {s.dosage} · {s.frequency}
                  </p>
                </div>
                <p className="font-mono text-sm text-slate-650">{s.time_of_day}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-6 p-5">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-slate-650/70">
          Delivery history
        </p>
        <div className="divide-y divide-teal-900/5">
          {deliveries.length === 0 && (
            <p className="py-3 text-sm text-slate-650">No deliveries yet.</p>
          )}
          {deliveries.map((d: any) => (
            <div key={d.id} className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm text-ink">{d.bed_label ?? "—"}</p>
                <p className="text-xs text-slate-650">
                  Requested {new Date(d.requested_at).toLocaleString()}
                </p>
              </div>
              <StatusPill status={d.status} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
