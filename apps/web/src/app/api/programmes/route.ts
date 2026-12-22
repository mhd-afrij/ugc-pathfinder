import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const universityId = searchParams.get("universityId")?.trim();
  const facultyId = searchParams.get("facultyId")?.trim();
  const streamId = searchParams.get("streamId")?.trim();
  const uniCode = searchParams.get("uniCode")?.trim();
  const districtId = searchParams.get("districtId")?.trim();
  const admissionYearId = searchParams.get("admissionYearId")?.trim();
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") || 24)));

  const where = {
    deletedAt: null,
    isPublished: true,
    ...(universityId ? { universityId } : {}),
    ...(facultyId ? { facultyId } : {}),
    ...(uniCode ? { code: { contains: uniCode, mode: "insensitive" as const } } : {}),
    ...(streamId ? { programme: { streamId } } : {}),
    ...(q
      ? {
          OR: [
            { code: { contains: q, mode: "insensitive" as const } },
            { programme: { nameEn: { contains: q, mode: "insensitive" as const } } },
            { university: { nameEn: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const [total, items] = await Promise.all([
    prisma.uniCode.count({ where }),
    prisma.uniCode.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        programme: { include: { stream: true } },
        university: true,
        campus: true,
        faculty: true,
        historicalCutoffs: {
          where: {
            isPublished: true,
            verificationStatus: "VERIFIED",
            ...(districtId ? { districtId } : {}),
            ...(admissionYearId ? { admissionYearId } : {}),
          },
          include: {
            admissionYear: true,
            district: true,
          },
          orderBy: { admissionYear: { startYear: "desc" } },
          take: 5,
        },
      },
      orderBy: [{ code: "asc" }],
    }),
  ]);

  return NextResponse.json({
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
    items,
  });
}
