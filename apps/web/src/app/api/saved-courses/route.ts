import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await requireAuth();
    const profile = await prisma.studentProfile.findUnique({ where: { userId: user.userId } });
    if (!profile) return NextResponse.json({ savedCourses: [] });

    const savedCourses = await prisma.studentSavedCourse.findMany({
      where: { studentProfileId: profile.id },
      include: {
        uniCode: {
          include: {
            programme: { include: { stream: true } },
            university: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ savedCourses });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load saved courses" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { uniCodeId, notes } = await req.json();
    if (!uniCodeId) {
      return NextResponse.json({ error: "uniCodeId is required" }, { status: 400 });
    }

    const profile = await prisma.studentProfile.upsert({
      where: { userId: user.userId },
      update: {},
      create: { userId: user.userId },
    });

    const saved = await prisma.studentSavedCourse.upsert({
      where: {
        studentProfileId_uniCodeId: {
          studentProfileId: profile.id,
          uniCodeId,
        },
      },
      update: { notes: notes ?? null },
      create: {
        studentProfileId: profile.id,
        uniCodeId,
        notes: notes ?? null,
      },
    });

    return NextResponse.json({ saved }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to save course" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(req.url);
    const uniCodeId = searchParams.get("uniCodeId");
    if (!uniCodeId) {
      return NextResponse.json({ error: "uniCodeId is required" }, { status: 400 });
    }

    const profile = await prisma.studentProfile.findUnique({ where: { userId: user.userId } });
    if (!profile) return NextResponse.json({ ok: true });

    await prisma.studentSavedCourse.deleteMany({
      where: { studentProfileId: profile.id, uniCodeId },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to remove saved course" }, { status: 500 });
  }
}
