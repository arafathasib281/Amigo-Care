"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Button, Card, Field, inputClass } from "@/components/ui";

type Patient = {
  id: number;
  patient_code: string;
  name: string;
  age: number | null;
  gender: string | null;
  bed_label: string | null;
  ward: string | null;
};
type Bed = { id: number; bed_label: string; ward: string; patient_id: number | null };

export default function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [beds, setBeds] = useState<Bed[]>([]);
  const [q, setQ] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", age: "", gender: "Female", phone: "", conditionNotes: "", bedId: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ patientCode: string; password: string } | null>(null);

  const load = useCallback(async (query?: string) => {
    const url = query ? `/api/patients?q=${encodeURIComponent(query)}` : "/api/patients";
    const [pRes, bRes] = await Promise.all([
      fetch(url).then((r) => r.json()),
      fetch("/api/beds").then((r) => r.json()),
    ]);
    setPatients(pRes.patients ?? []);
    setBeds(bRes.beds ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    load(q);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/patients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setError(data.error);
      return;
    }
    setCreated(data.loginInfo);
    setForm({ name: "", age: "", gender: "Female", phone: "", conditionNotes: "", bedId: "" });
    load();
  }

  const availableBeds = beds.filter((b) => !b.patient_id);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Patients & beds</h1>
          <p className="text-sm text-slate-650">Register patients and assign them to an RFID-tagged bed.</p>
        </div>
        <Button onClick={() => { setShowForm((v) => !v); setCreated(null); }}>
          {showForm ? "Close" : "Register patient"}
        </Button>
      </div>

      {showForm && (
        <Card className="mb-6 p-6">
          {created ? (
            <div>
              <p className="font-display text-lg font-semibold text-ink">Patient registered</p>
              <p className="mt-2 text-sm text-slate-650">Share these login details with the patient:</p>
              <div className="mt-3 inline-block rounded-lg bg-teal-50 px-4 py-3 font-mono text-sm text-teal-700">
                ID: {created.patientCode} &nbsp;·&nbsp; Password: {created.password}
              </div>
              <div className="mt-4">
                <Button variant="secondary" size="sm" onClick={() => setCreated(null)}>
                  Register another
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCreate} className="grid grid-cols-2 gap-4">
              <Field label="Full name">
                <input
                  className={inputClass}
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Abdul Karim"
                />
              </Field>
              <Field label="Age">
                <input
                  className={inputClass}
                  type="number"
                  value={form.age}
                  onChange={(e) => setForm({ ...form, age: e.target.value })}
                  placeholder="72"
                />
              </Field>
              <Field label="Gender">
                <select
                  className={inputClass}
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                >
                  <option>Female</option>
                  <option>Male</option>
                  <option>Other</option>
                </select>
              </Field>
              <Field label="Phone">
                <input
                  className={inputClass}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="017xxxxxxxx"
                />
              </Field>
              <Field label="Assign bed / RFID tag" hint="Only unoccupied beds are shown.">
                <select
                  className={inputClass}
                  value={form.bedId}
                  onChange={(e) => setForm({ ...form, bedId: e.target.value })}
                >
                  <option value="">No bed yet</option>
                  {availableBeds.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bed_label} — {b.ward}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Condition notes">
                <input
                  className={inputClass}
                  value={form.conditionNotes}
                  onChange={(e) => setForm({ ...form, conditionNotes: e.target.value })}
                  placeholder="Hypertension, post-surgery"
                />
              </Field>
              {error && <p className="col-span-2 text-sm text-coral-500">{error}</p>}
              <div className="col-span-2">
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Registering…" : "Register patient"}
                </Button>
              </div>
            </form>
          )}
        </Card>
      )}

      <form onSubmit={handleSearch} className="mb-4">
        <input
          className={inputClass}
          placeholder="Search by patient name, ID, or bed…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </form>

      <Card className="divide-y divide-teal-900/5">
        {patients.length === 0 && (
          <p className="p-6 text-sm text-slate-650">No patients found.</p>
        )}
        {patients.map((p) => (
          <Link
            key={p.id}
            href={`/staff/patients/${p.id}`}
            className="flex items-center justify-between px-6 py-4 transition hover:bg-mist"
          >
            <div>
              <p className="font-medium text-ink">{p.name}</p>
              <p className="text-xs text-slate-650">
                {p.patient_code} · {p.age ? `${p.age} yrs` : "Age n/a"} · {p.gender ?? "—"}
              </p>
            </div>
            <div className="text-right">
              {p.bed_label ? (
                <p className="text-sm font-medium text-teal-600">{p.bed_label}</p>
              ) : (
                <p className="text-sm text-coral-500">No bed assigned</p>
              )}
              <p className="text-xs text-slate-650/70">{p.ward ?? ""}</p>
            </div>
          </Link>
        ))}
      </Card>
    </div>
  );
}
