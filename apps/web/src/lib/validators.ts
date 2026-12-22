import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email("Valid email is required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  fullName: z.string().min(2, "Full name is required").max(120),
  preferredLanguage: z.enum(["en", "ta", "si"]).default("en"),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const studentProfileSchema = z.object({
  examinationYearId: z.string().min(1).nullable().optional(),
  districtId: z.string().min(1).nullable().optional(),
  streamId: z.string().min(1).nullable().optional(),
  officialZScore: z
    .number()
    .min(-4.0, "Z-Score must be >= -4.0000")
    .max(4.0, "Z-Score must be <= 4.0000")
    .nullable()
    .optional(),
  generalTestMarks: z.number().int().min(0).max(100).nullable().optional(),
  englishGrade: z.enum(["A", "B", "C", "S", "F"]).nullable().optional(),
  results: z
    .array(
      z.object({
        subjectId: z.string().min(1),
        grade: z.enum(["A", "B", "C", "S", "F"]),
      })
    )
    .max(6)
    .optional(),
});

export const preferenceListCreateSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(400).optional(),
  uniCodeIds: z.array(z.string().min(1)).max(120).default([]),
});

export const preferenceListUpdateSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  description: z.string().max(400).nullable().optional(),
  uniCodeIds: z.array(z.string().min(1)).max(120).optional(),
});

export const cutoffCreateSchema = z.object({
  admissionYearId: z.string().min(1),
  districtId: z.string().min(1),
  uniCodeId: z.string().min(1),
  valueType: z.enum(["NUMERIC", "NQC", "NOT_OFFERED"]),
  cutoffZScore: z.number().min(-4).max(4).nullable().optional(),
  rawValue: z.string().min(1),
  sourceHandbookId: z.string().nullable().optional(),
  sourcePageNumber: z.number().int().positive().nullable().optional(),
});

export const cutoffVerifySchema = z.object({
  status: z.enum(["VERIFIED", "REJECTED", "NEEDS_REVIEW"]),
  publish: z.boolean().default(false),
  notes: z.string().max(500).optional(),
  correctedZScore: z.number().min(-4).max(4).nullable().optional(),
  correctedValueType: z.enum(["NUMERIC", "NQC", "NOT_OFFERED"]).optional(),
});
