import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

/**
 * This endpoint is what the physical Amigo robot calls over Wi-Fi the moment
 * its RFID reader picks up a bed tag after stopping on the line.
 * Body: { tagUid: string }
 * In this demo, the staff dashboard's "Simulate RFID Scan" button calls the
 * exact same endpoint, so wiring up the real ESP32 / Arduino module later is
 * just a matter of pointing it at POST /api/robot/scan with the tag it reads.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const tagUid = body?.tagUid?.toString().trim();

  if (!tagUid) {
    return NextResponse.json({ error: "tagUid is required." }, { status: 400 });
  }

  const bed = db.prepare("SELECT * FROM beds WHERE rfid_tag_uid = ?").get(tagUid) as any;
  if (!bed) {
    return NextResponse.json({ error: "Unrecognized RFID tag." }, { status: 404 });
  }

  const robot = db.prepare("SELECT * FROM robot_status WHERE id = 1").get() as any;
  if (!robot?.active_delivery_id) {
    return NextResponse.json(
      { error: "Amigo isn't currently out on a delivery." },
      { status: 409 }
    );
  }

  const delivery = db
    .prepare("SELECT * FROM deliveries WHERE id = ?")
    .get(robot.active_delivery_id) as any;

  if (!delivery || delivery.bed_id !== bed.id) {
    return NextResponse.json(
      { error: "This tag doesn't match the bed for the current delivery." },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  db.prepare("UPDATE deliveries SET status = 'ARRIVED', arrived_at = ? WHERE id = ?").run(
    now,
    delivery.id
  );
  db.prepare(
    `UPDATE robot_status SET status = 'ARRIVED', current_location = ?, updated_at = ? WHERE id = 1`
  ).run(`Arrived at ${bed.bed_label} (${bed.ward})`, now);

  const patient = db.prepare("SELECT * FROM patients WHERE id = ?").get(delivery.patient_id) as any;

  db.prepare(
    `INSERT INTO notifications (audience, type, message, patient_id, delivery_id) VALUES ('STAFF', 'ARRIVED', ?, ?, ?)`
  ).run(
    `Amigo read the RFID tag at ${bed.bed_label} and confirmed it's ${patient?.name ?? "the patient"}'s bed. Please confirm the handoff.`,
    delivery.patient_id,
    delivery.id
  );

  return NextResponse.json({ ok: true, bed, delivery: { id: delivery.id, status: "ARRIVED" } });
}
