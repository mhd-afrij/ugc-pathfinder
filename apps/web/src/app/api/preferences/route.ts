import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { preferenceListCreateSchema, preferenceListUpdateSchema } from "@/lib/validators";
import { recordAuditLog } from "@/lib/audit";

async function getMaxPreferenceLimit(): Promise<number> {
  const setting = await prisma.systemSetting.findUnique({
    where: { key: "max_preference_list_items" },
  });
  const val = setting?.value as { limit?: number } | null;
  return typeof val?.limit === "number" ? val.limit : 120;
}

export async function GET() {
  try {
    const user = await requireAuth();
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: user.userId },
    });
    if (!profile) {
      return NextResponse.json({ lists: [] });
    }

    const lists = await prisma.studentPreferenceList.findMany({
      where: { studentProfileId: profile.id, deletedAt: null },
      include: {
        preferences: {
          orderBy: { rankOrder: "asc" },
          include: {
            uniCode: {
              include: {
                programme: { include: { stream: true } },
                university: true,
              },
            },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json({ lists });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load preference lists" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = preferenceListCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const maxLimit = await getMaxPreferenceLimit();
    if (parsed.data.uniCodeIds.length > maxLimit) {
      return NextResponse.json(
        { error: `Maximum ${maxLimit} Uni-Codes allowed per preference list` },
        { status: 400 }
      );
    }

    const profile = await prisma.studentProfile.upsert({
      where: { userId: user.userId },
      update: {},
      create: { userId: user.userId },
    });

    const uniqueIds = Array.from(new Set(parsed.data.uniCodeIds));
    const list = await prisma.studentPreferenceList.create({
      data: {
        studentProfileId: profile.id,
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        preferences: {
          create: uniqueIds.map((uniCodeId, index) => ({
            uniCodeId,
            rankOrder: index + 1,
          })),
        },
      },
      include: {
        preferences: {
          orderBy: { rankOrder: "asc" },
          include: { uniCode: { include: { programme: true, university: true } } },
        },
      },
    });

    await recordAuditLog({
      actorUserId: user.userId,
      action: "CREATE",
      entityType: "PREFERENCE_LIST",
      entityId: list.id,
      newValue: { name: list.name, count: uniqueIds.length },
    });

    return NextResponse.json({ list }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to create preference list" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const { listId, ...rest } = body;
    if (!listId || typeof listId !== "string") {
      return NextResponse.json({ error: "listId is required" }, { status: 400 });
    }

    const parsed = preferenceListUpdateSchema.safeParse(rest);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existing = await prisma.studentPreferenceList.findUnique({
      where: { id: listId },
      include: { studentProfile: true },
    });
    if (!existing || existing.deletedAt || existing.studentProfile.userId !== user.userId) {
      return NextResponse.json({ error: "Preference list not found" }, { status: 404 });
    }

    const maxLimit = await getMaxPreferenceLimit();
    if (parsed.data.uniCodeIds && parsed.data.uniCodeIds.length > maxLimit) {
      return NextResponse.json(
        { error: `Maximum ${maxLimit} Uni-Codes allowed per preference list` },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.data.uniCodeIds) {
        const uniqueIds = Array.from(new Set(parsed.data.uniCodeIds));
        await tx.studentPreference.deleteMany({ where: { preferenceListId: listId } });
        if (uniqueIds.length > 0) {
          await tx.studentPreference.createMany({
            data: uniqueIds.map((uniCodeId, index) => ({
              preferenceListId: listId,
              uniCodeId,
              rankOrder: index + 1,
            })),
          });
        }
      }

      return tx.studentPreferenceList.update({
        where: { id: listId },
        data: {
          ...(parsed.data.name ? { name: parsed.data.name } : {}),
          ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        },
        include: {
          preferences: {
            orderBy: { rankOrder: "asc" },
            include: { uniCode: { include: { programme: true, university: true } } },
          },
        },
      });
    });

    return NextResponse.json({ list: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to update preference list" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(req.url);
    const listId = searchParams.get("listId");
    if (!listId) {
      return NextResponse.json({ error: "listId is required" }, { status: 400 });
    }

    const existing = await prisma.studentPreferenceList.findUnique({
      where: { id: listId },
      include: { studentProfile: true },
    });
    if (!existing || existing.studentProfile.userId !== user.userId) {
      return NextResponse.json({ error: "Preference list not found" }, { status: 404 });
    }

    await prisma.studentPreferenceList.update({
      where: { id: listId },
      data: { deletedAt: new Date() },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to delete preference list" }, { status: 500 });
  }
}
