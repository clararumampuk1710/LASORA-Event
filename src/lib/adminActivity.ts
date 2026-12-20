import type { PoolConnection } from "mysql2/promise";
import { db } from "@/lib/db";

export type AdminActivityType =
  | "activity_created"
  | "activity_approved"
  | "activity_rejected"
  | "activity_updated"
  | "activity_deleted"
  | "user_created"
  | "registration_approved"
  | "registration_rejected"
  | "user_updated";

interface AdminActivityInput {
  actorId: string;
  actorName: string;
  type: AdminActivityType;
  title: string;
  details: string;
}

export async function recordAdminActivity(
  input: AdminActivityInput,
  connection?: PoolConnection,
): Promise<void> {
  const executor = connection ?? db;
  await executor.execute(
    `INSERT INTO admin_activity_log (actor_id, actor_name, activity_type, title, details)
     VALUES (?, ?, ?, ?, ?)`,
    [
      input.actorId,
      input.actorName,
      input.type,
      input.title.slice(0, 255),
      input.details,
    ],
  );
}
