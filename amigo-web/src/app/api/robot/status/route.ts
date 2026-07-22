import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const robot = db.prepare("SELECT * FROM robot_status WHERE id = 1").get() as any;

  let activeDelivery = null;
  if (robot?.active_delivery_id) {
    activeDelivery = db
      .prepare(
        `SELECT d.*, p.name as patient_name, b.bed_label
         FROM deliveries d JOIN patients p ON d.patient_id = p.id
         LEFT JOIN beds b ON d.bed_id = b.id
         WHERE d.id = ?`
      )
      .get(robot.active_delivery_id);
  }

  return NextResponse.json({ robot, activeDelivery });
}
