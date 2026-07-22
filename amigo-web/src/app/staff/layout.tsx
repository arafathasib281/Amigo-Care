import { getSession } from "@/lib/auth";
import { StaffNav } from "@/components/StaffNav";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  return (
    <div className="flex min-h-screen bg-mist">
      <StaffNav name={session?.name ?? "Staff"} />
      <div className="flex-1 overflow-x-hidden">
        <div className="mx-auto max-w-5xl px-8 py-8">{children}</div>
      </div>
    </div>
  );
}
