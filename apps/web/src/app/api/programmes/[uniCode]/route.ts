import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ uniCode: string }> }
) {
  const { uniCode } = await context.params;
  const code = decodeURIComponent(uniCode).toUpperCase().trim();

  const item = await prisma.uniCode.findUnique({
    where: { code },
    include: {
      programme: {
        include: {
          stream: true,
          eligibilityRules: {
            where: { isPublished: true },
            include: {
              stream: true,
              subjectRequirements: { include: { subject: true } },
              aptitudeRequirements: true,
              sourceHandbook: { select: { id: true, title: true } },
            },
          },
        },
      },
      university: true,
      campus: true,
      faculty: true,
      eligibilityRules: {
        where: { isPublished: true },
        include: {
          stream: true,
          subjectRequirements: { include: { subject: true } },
          aptitudeRequirements: true,
        },
      },
      historicalCutoffs: {
        where: { isPublished: true, verificationStatus: "VERIFIED" },
        include: {
          admissionYear: { include: { examinationYear: true } },
          district: true,
          sourceHandbook: { select: { id: true, title: true } },
        },
        orderBy: [{ admissionYear: { startYear: "desc" } }, { district: { nameEn: "asc" } }],
      },
    },
  });

  if (!item || item.deletedAt || !item.isPublished) {
    return NextResponse.json({ error: "Uni-Code not found" }, { status: 404 });
  }

  return NextResponse.json({ item });
}
