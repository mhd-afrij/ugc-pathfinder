-- AlterTable
ALTER TABLE "eligibility_rules" ADD COLUMN     "eligible_stream_codes" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "original_condition_text" TEXT,
ADD COLUMN     "verification_status" "VerificationStatus" NOT NULL DEFAULT 'VERIFIED';

-- AlterTable
ALTER TABLE "student_profiles" ADD COLUMN     "attempt_number" INTEGER DEFAULT 1,
ADD COLUMN     "common_general_previous_pass" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "obtained_in_same_sitting" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "general_eligibility_rules" (
    "id" TEXT NOT NULL,
    "admission_year_id" TEXT NOT NULL,
    "min_subjects_required" INTEGER NOT NULL DEFAULT 3,
    "min_subject_grade" "AlGrade" NOT NULL DEFAULT 'S',
    "require_same_sitting" BOOLEAN NOT NULL DEFAULT true,
    "max_attempts_allowed" INTEGER NOT NULL DEFAULT 3,
    "min_common_general_marks" INTEGER NOT NULL DEFAULT 30,
    "allow_prior_common_general" BOOLEAN NOT NULL DEFAULT true,
    "official_rule_text" TEXT NOT NULL,
    "source_handbook_id" TEXT,
    "source_page_number" INTEGER,
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_eligibility_rules_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "general_eligibility_rules_admission_year_id_key" ON "general_eligibility_rules"("admission_year_id");

-- CreateIndex
CREATE INDEX "eligibility_rules_admission_year_id_idx" ON "eligibility_rules"("admission_year_id");

-- AddForeignKey
ALTER TABLE "general_eligibility_rules" ADD CONSTRAINT "general_eligibility_rules_admission_year_id_fkey" FOREIGN KEY ("admission_year_id") REFERENCES "admission_years"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_eligibility_rules" ADD CONSTRAINT "general_eligibility_rules_source_handbook_id_fkey" FOREIGN KEY ("source_handbook_id") REFERENCES "handbook_documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;
