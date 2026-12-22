import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export interface AuditInput {
  actorUserId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  previousValue?: unknown;
  newValue?: unknown;
  ipAddress?: string | null;
}

export async function recordAuditLog(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorUserId: input.actorUserId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        previousValue:
          input.previousValue !== undefined
            ? (input.previousValue as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        newValue:
          input.newValue !== undefined
            ? (input.newValue as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        ipAddress: input.ipAddress ?? null,
      },
    });
  } catch (err) {
    // Never silently ignore; log to server stderr for monitoring
    console.error("[AUDIT_LOG_ERROR]", err);
  }
}
