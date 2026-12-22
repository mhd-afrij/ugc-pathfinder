import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [districts, streams, subjects, examinationYears, admissionYears, universities] =
    await Promise.all([
      prisma.district.findMany({ orderBy: { nameEn: "asc" } }),
      prisma.alStream.findMany({ orderBy: { nameEn: "asc" } }),
      prisma.subject.findMany({ orderBy: { nameEn: "asc" } }),
      prisma.examinationYear.findMany({ where: { isActive: true }, orderBy: { year: "desc" } }),
      prisma.admissionYear.findMany({ orderBy: { startYear: "desc" } }),
      prisma.university.findMany({
        where: { deletedAt: null, isPublished: true },
        orderBy: { nameEn: "asc" },
        select: { id: true, code: true, nameEn: true, shortName: true, city: true },
      }),
    ]);

  return NextResponse.json({
    districts,
    streams,
    subjects,
    examinationYears,
    admissionYears,
    universities,
  });
}
