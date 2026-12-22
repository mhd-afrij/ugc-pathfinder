import { NextRequest, NextResponse } from "next/server";
import { RoleCode } from "@prisma/client";
import path from "path";
import fs from "fs/promises";
import { AuthError, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    await requireRole([RoleCode.ADMIN, RoleCode.SUPER_ADMIN]);
    const handbooks = await prisma.handbookDocument.findMany({
      include: {
        admissionYear: true,
        uploadedBy: { select: { id: true, fullName: true, email: true } },
        extractionLogs: { orderBy: { createdAt: "desc" }, take: 15 },
        _count: { select: { historicalCutoffs: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ handbooks });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load handbooks" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireRole([RoleCode.ADMIN, RoleCode.SUPER_ADMIN]);
    const formData = await req.formData();
    const file = formData.get("file");
    const title = String(formData.get("title") || "UGC Student Handbook").trim();
    const admissionYearId = formData.get("admissionYearId")
      ? String(formData.get("admissionYearId"))
      : null;

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "PDF file is required" }, { status: 400 });
    }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json({ error: "Only PDF files are allowed" }, { status: 400 });
    }
    const maxBytes = Number(process.env.MAX_UPLOAD_SIZE_MB || 25) * 1024 * 1024;
    if (file.size > maxBytes) {
      return NextResponse.json({ error: "File exceeds maximum allowed size" }, { status: 413 });
    }

    const uploadDir = path.resolve(process.cwd(), "../../uploads/handbooks");
    await fs.mkdir(uploadDir, { recursive: true });
    const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const destPath = path.join(uploadDir, safeName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(destPath, buffer);

    const handbook = await prisma.handbookDocument.create({
      data: {
        title,
        fileName: file.name,
        filePath: destPath,
        fileSizeBytes: file.size,
        mimeType: file.type || "application/pdf",
        admissionYearId,
        extractionStatus: "PENDING",
        verificationStatus: "PENDING",
        uploadedById: admin.userId,
      },
    });

    await recordAuditLog({
      actorUserId: admin.userId,
      action: "UPLOAD",
      entityType: "HANDBOOK_DOCUMENT",
      entityId: handbook.id,
      newValue: { title, fileName: file.name, size: file.size },
    });

    // Trigger Python FastAPI PDF extraction service if reachable
    const pdfServiceUrl = process.env.PDF_SERVICE_URL || "http://127.0.0.1:8001";
    const apiKey = process.env.PDF_SERVICE_API_KEY || "dev-internal-pdf-service-key";

    try {
      await prisma.handbookDocument.update({
        where: { id: handbook.id },
        data: { extractionStatus: "PROCESSING" },
      });

      const resp = await fetch(`${pdfServiceUrl}/extract/by-path`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
        },
        body: JSON.stringify({ file_path: destPath }),
      });

      if (resp.ok) {
        const extracted = await resp.json();
        await prisma.handbookDocument.update({
          where: { id: handbook.id },
          data: {
            sha256Hash: extracted.sha256_hash,
            pageCount: extracted.page_count,
            extractionStatus: "EXTRACTED",
          },
        });
        if (Array.isArray(extracted.logs) && extracted.logs.length > 0) {
          await prisma.handbookExtractionLog.createMany({
            data: extracted.logs.slice(0, 100).map((l: { stage: string; status: string; page_number?: number; message: string }) => ({
              handbookDocumentId: handbook.id,
              stage: l.stage,
              status: l.status,
              pageNumber: l.page_number ?? null,
              message: l.message,
            })),
          });
        }
      } else {
        await prisma.handbookDocument.update({
          where: { id: handbook.id },
          data: { extractionStatus: "FAILED" },
        });
      }
    } catch {
      await prisma.handbookExtractionLog.create({
        data: {
          handbookDocumentId: handbook.id,
          stage: "DISPATCH",
          status: "WARNING",
          message: "PDF service offline during upload; handbook queued for extraction.",
        },
      });
    }

    const updated = await prisma.handbookDocument.findUnique({
      where: { id: handbook.id },
      include: { extractionLogs: true, admissionYear: true },
    });

    return NextResponse.json({ handbook: updated }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[UPLOAD_HANDBOOK_ERROR]", error);
    return NextResponse.json({ error: "Failed to upload handbook" }, { status: 500 });
  }
}
