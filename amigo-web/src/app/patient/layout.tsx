import { PatientNav } from "@/components/PatientNav";

export default function PatientLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-mist">
      <PatientNav />
      <div className="mx-auto max-w-3xl px-6 py-8">{children}</div>
    </div>
  );
}
