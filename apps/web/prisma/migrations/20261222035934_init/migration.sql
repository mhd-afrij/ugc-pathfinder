-- CreateEnum
CREATE TYPE "RoleCode" AS ENUM ('PUBLIC', 'STUDENT', 'ADMIN', 'SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "AlGrade" AS ENUM ('A', 'B', 'C', 'S', 'F');

-- CreateEnum
CREATE TYPE "RequirementType" AS ENUM ('MANDATORY', 'ONE_OF_GROUP', 'OPTIONAL_BOOST');

-- CreateEnum
CREATE TYPE "ExtractionStatus" AS ENUM ('PENDING', 'PROCESSING', 'EXTRACTED', 'FAILED');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED', 'NEEDS_REVIEW');

-- CreateEnum
CREATE TYPE "CutoffValueType" AS ENUM ('NUMERIC', 'NQC', 'NOT_OFFERED');

-- CreateTable
CREATE TABLE "roles" (
    "id" TEXT NOT NULL,
    "code" "RoleCode" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "role_id" TEXT NOT NULL,
    "permission_id" TEXT NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("role_id","permission_id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "preferred_language" TEXT NOT NULL DEFAULT 'en',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "role_id" TEXT NOT NULL,
    "last_login_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "password_reset_tokens" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_years" (
    "id" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "examination_years_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_years" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "start_year" INTEGER NOT NULL,
    "end_year" INTEGER NOT NULL,
    "examination_year_id" TEXT,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "is_current_cycle" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admission_years_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "districts" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "name_ta" TEXT,
    "name_si" TEXT,
    "province" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "districts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "al_streams" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "name_ta" TEXT,
    "name_si" TEXT,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "al_streams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subjects" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "name_ta" TEXT,
    "name_si" TEXT,
    "category" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "examination_year_id" TEXT,
    "district_id" TEXT,
    "stream_id" TEXT,
    "official_z_score" DECIMAL(6,4),
    "z_score_verified" BOOLEAN NOT NULL DEFAULT false,
    "general_test_marks" INTEGER,
    "english_grade" "AlGrade",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_results" (
    "id" TEXT NOT NULL,
    "student_profile_id" TEXT NOT NULL,
    "subject_id" TEXT NOT NULL,
    "grade" "AlGrade" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_saved_courses" (
    "id" TEXT NOT NULL,
    "student_profile_id" TEXT NOT NULL,
    "uni_code_id" TEXT NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_saved_courses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_preference_lists" (
    "id" TEXT NOT NULL,
    "student_profile_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_preference_lists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_preferences" (
    "id" TEXT NOT NULL,
    "preference_list_id" TEXT NOT NULL,
    "uni_code_id" TEXT NOT NULL,
    "rank_order" INTEGER NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "universities" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "name_ta" TEXT,
    "name_si" TEXT,
    "short_name" TEXT,
    "website" TEXT,
    "city" TEXT,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "universities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campuses" (
    "id" TEXT NOT NULL,
    "university_id" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "name_ta" TEXT,
    "name_si" TEXT,
    "location" TEXT,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "campuses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "faculties" (
    "id" TEXT NOT NULL,
    "university_id" TEXT NOT NULL,
    "campus_id" TEXT,
    "name_en" TEXT NOT NULL,
    "name_ta" TEXT,
    "name_si" TEXT,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "faculties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "degree_programmes" (
    "id" TEXT NOT NULL,
    "course_code" TEXT,
    "name_en" TEXT NOT NULL,
    "name_ta" TEXT,
    "name_si" TEXT,
    "description_en" TEXT,
    "description_ta" TEXT,
    "description_si" TEXT,
    "duration_years" INTEGER,
    "mediums" TEXT[] DEFAULT ARRAY['English']::TEXT[],
    "stream_id" TEXT,
    "is_all_island_merit" BOOLEAN NOT NULL DEFAULT false,
    "has_aptitude_test" BOOLEAN NOT NULL DEFAULT false,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "degree_programmes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "uni_codes" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "programme_id" TEXT NOT NULL,
    "university_id" TEXT NOT NULL,
    "campus_id" TEXT,
    "faculty_id" TEXT,
    "proposed_intake" INTEGER,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "uni_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "eligibility_rules" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "programme_id" TEXT NOT NULL,
    "uni_code_id" TEXT,
    "stream_id" TEXT,
    "admission_year_id" TEXT,
    "min_passes_required" INTEGER NOT NULL DEFAULT 3,
    "min_general_test_marks" INTEGER,
    "min_english_grade" "AlGrade",
    "general_condition_notes" TEXT,
    "requires_manual_check" BOOLEAN NOT NULL DEFAULT false,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "source_handbook_id" TEXT,
    "source_page_number" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "eligibility_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "course_subject_requirements" (
    "id" TEXT NOT NULL,
    "eligibility_rule_id" TEXT NOT NULL,
    "subject_id" TEXT NOT NULL,
    "minimum_grade" "AlGrade" NOT NULL DEFAULT 'S',
    "requirement_type" "RequirementType" NOT NULL DEFAULT 'MANDATORY',
    "group_key" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "course_subject_requirements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aptitude_requirements" (
    "id" TEXT NOT NULL,
    "eligibility_rule_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "is_practical_test" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "aptitude_requirements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "handbook_documents" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "file_path" TEXT NOT NULL,
    "file_size_bytes" INTEGER NOT NULL,
    "mime_type" TEXT NOT NULL,
    "sha256_hash" TEXT,
    "page_count" INTEGER,
    "admission_year_id" TEXT,
    "extraction_status" "ExtractionStatus" NOT NULL DEFAULT 'PENDING',
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "uploaded_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "handbook_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "handbook_extraction_logs" (
    "id" TEXT NOT NULL,
    "handbook_document_id" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "page_number" INTEGER,
    "message" TEXT NOT NULL,
    "details" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "handbook_extraction_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "historical_cutoffs" (
    "id" TEXT NOT NULL,
    "admission_year_id" TEXT NOT NULL,
    "district_id" TEXT NOT NULL,
    "uni_code_id" TEXT NOT NULL,
    "value_type" "CutoffValueType" NOT NULL DEFAULT 'NUMERIC',
    "cutoff_z_score" DECIMAL(6,4),
    "raw_value" TEXT NOT NULL,
    "is_all_island_merit" BOOLEAN NOT NULL DEFAULT false,
    "has_aptitude_test" BOOLEAN NOT NULL DEFAULT false,
    "source_handbook_id" TEXT,
    "source_page_number" INTEGER,
    "extraction_method" TEXT NOT NULL DEFAULT 'MANUAL',
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "historical_cutoffs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_verification_records" (
    "id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "historical_cutoff_id" TEXT,
    "handbook_document_id" TEXT,
    "status" "VerificationStatus" NOT NULL,
    "reviewer_id" TEXT,
    "notes" TEXT,
    "previous_value" JSONB,
    "new_value" JSONB,
    "reviewed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "data_verification_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actor_user_id" TEXT,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "previous_value" JSONB,
    "new_value" JSONB,
    "ip_address" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_settings" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "description" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "system_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_code_key" ON "roles"("code");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_code_key" ON "permissions"("code");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_id_idx" ON "users"("role_id");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "password_reset_tokens_token_hash_key" ON "password_reset_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "password_reset_tokens_user_id_idx" ON "password_reset_tokens"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "examination_years_year_key" ON "examination_years"("year");

-- CreateIndex
CREATE UNIQUE INDEX "admission_years_label_key" ON "admission_years"("label");

-- CreateIndex
CREATE INDEX "admission_years_start_year_idx" ON "admission_years"("start_year");

-- CreateIndex
CREATE UNIQUE INDEX "districts_code_key" ON "districts"("code");

-- CreateIndex
CREATE UNIQUE INDEX "districts_name_en_key" ON "districts"("name_en");

-- CreateIndex
CREATE UNIQUE INDEX "al_streams_code_key" ON "al_streams"("code");

-- CreateIndex
CREATE UNIQUE INDEX "al_streams_name_en_key" ON "al_streams"("name_en");

-- CreateIndex
CREATE UNIQUE INDEX "subjects_code_key" ON "subjects"("code");

-- CreateIndex
CREATE INDEX "subjects_name_en_idx" ON "subjects"("name_en");

-- CreateIndex
CREATE UNIQUE INDEX "student_profiles_user_id_key" ON "student_profiles"("user_id");

-- CreateIndex
CREATE INDEX "student_profiles_district_id_idx" ON "student_profiles"("district_id");

-- CreateIndex
CREATE INDEX "student_profiles_stream_id_idx" ON "student_profiles"("stream_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_results_student_profile_id_subject_id_key" ON "student_results"("student_profile_id", "subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_saved_courses_student_profile_id_uni_code_id_key" ON "student_saved_courses"("student_profile_id", "uni_code_id");

-- CreateIndex
CREATE INDEX "student_preference_lists_student_profile_id_idx" ON "student_preference_lists"("student_profile_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_preferences_preference_list_id_uni_code_id_key" ON "student_preferences"("preference_list_id", "uni_code_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_preferences_preference_list_id_rank_order_key" ON "student_preferences"("preference_list_id", "rank_order");

-- CreateIndex
CREATE UNIQUE INDEX "universities_code_key" ON "universities"("code");

-- CreateIndex
CREATE UNIQUE INDEX "universities_name_en_key" ON "universities"("name_en");

-- CreateIndex
CREATE UNIQUE INDEX "campuses_university_id_name_en_key" ON "campuses"("university_id", "name_en");

-- CreateIndex
CREATE UNIQUE INDEX "faculties_university_id_name_en_key" ON "faculties"("university_id", "name_en");

-- CreateIndex
CREATE INDEX "degree_programmes_name_en_idx" ON "degree_programmes"("name_en");

-- CreateIndex
CREATE INDEX "degree_programmes_stream_id_idx" ON "degree_programmes"("stream_id");

-- CreateIndex
CREATE UNIQUE INDEX "uni_codes_code_key" ON "uni_codes"("code");

-- CreateIndex
CREATE INDEX "uni_codes_university_id_idx" ON "uni_codes"("university_id");

-- CreateIndex
CREATE INDEX "uni_codes_programme_id_idx" ON "uni_codes"("programme_id");

-- CreateIndex
CREATE INDEX "eligibility_rules_programme_id_idx" ON "eligibility_rules"("programme_id");

-- CreateIndex
CREATE INDEX "eligibility_rules_uni_code_id_idx" ON "eligibility_rules"("uni_code_id");

-- CreateIndex
CREATE INDEX "eligibility_rules_stream_id_idx" ON "eligibility_rules"("stream_id");

-- CreateIndex
CREATE UNIQUE INDEX "course_subject_requirements_eligibility_rule_id_subject_id__key" ON "course_subject_requirements"("eligibility_rule_id", "subject_id", "group_key");

-- CreateIndex
CREATE INDEX "handbook_documents_admission_year_id_idx" ON "handbook_documents"("admission_year_id");

-- CreateIndex
CREATE INDEX "handbook_extraction_logs_handbook_document_id_idx" ON "handbook_extraction_logs"("handbook_document_id");

-- CreateIndex
CREATE INDEX "historical_cutoffs_uni_code_id_admission_year_id_idx" ON "historical_cutoffs"("uni_code_id", "admission_year_id");

-- CreateIndex
CREATE INDEX "historical_cutoffs_district_id_admission_year_id_idx" ON "historical_cutoffs"("district_id", "admission_year_id");

-- CreateIndex
CREATE INDEX "historical_cutoffs_verification_status_is_published_idx" ON "historical_cutoffs"("verification_status", "is_published");

-- CreateIndex
CREATE UNIQUE INDEX "historical_cutoffs_admission_year_id_district_id_uni_code_i_key" ON "historical_cutoffs"("admission_year_id", "district_id", "uni_code_id");

-- CreateIndex
CREATE INDEX "data_verification_records_entity_type_status_idx" ON "data_verification_records"("entity_type", "status");

-- CreateIndex
CREATE INDEX "data_verification_records_historical_cutoff_id_idx" ON "data_verification_records"("historical_cutoff_id");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_actor_user_id_idx" ON "audit_logs"("actor_user_id");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "system_settings_key_key" ON "system_settings"("key");

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_years" ADD CONSTRAINT "admission_years_examination_year_id_fkey" FOREIGN KEY ("examination_year_id") REFERENCES "examination_years"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_examination_year_id_fkey" FOREIGN KEY ("examination_year_id") REFERENCES "examination_years"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_stream_id_fkey" FOREIGN KEY ("stream_id") REFERENCES "al_streams"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_results" ADD CONSTRAINT "student_results_student_profile_id_fkey" FOREIGN KEY ("student_profile_id") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_results" ADD CONSTRAINT "student_results_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_saved_courses" ADD CONSTRAINT "student_saved_courses_student_profile_id_fkey" FOREIGN KEY ("student_profile_id") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_saved_courses" ADD CONSTRAINT "student_saved_courses_uni_code_id_fkey" FOREIGN KEY ("uni_code_id") REFERENCES "uni_codes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preference_lists" ADD CONSTRAINT "student_preference_lists_student_profile_id_fkey" FOREIGN KEY ("student_profile_id") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferences" ADD CONSTRAINT "student_preferences_preference_list_id_fkey" FOREIGN KEY ("preference_list_id") REFERENCES "student_preference_lists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferences" ADD CONSTRAINT "student_preferences_uni_code_id_fkey" FOREIGN KEY ("uni_code_id") REFERENCES "uni_codes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campuses" ADD CONSTRAINT "campuses_university_id_fkey" FOREIGN KEY ("university_id") REFERENCES "universities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "faculties" ADD CONSTRAINT "faculties_university_id_fkey" FOREIGN KEY ("university_id") REFERENCES "universities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "faculties" ADD CONSTRAINT "faculties_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "campuses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "degree_programmes" ADD CONSTRAINT "degree_programmes_stream_id_fkey" FOREIGN KEY ("stream_id") REFERENCES "al_streams"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uni_codes" ADD CONSTRAINT "uni_codes_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "degree_programmes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uni_codes" ADD CONSTRAINT "uni_codes_university_id_fkey" FOREIGN KEY ("university_id") REFERENCES "universities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uni_codes" ADD CONSTRAINT "uni_codes_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "campuses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uni_codes" ADD CONSTRAINT "uni_codes_faculty_id_fkey" FOREIGN KEY ("faculty_id") REFERENCES "faculties"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "eligibility_rules" ADD CONSTRAINT "eligibility_rules_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "degree_programmes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "eligibility_rules" ADD CONSTRAINT "eligibility_rules_uni_code_id_fkey" FOREIGN KEY ("uni_code_id") REFERENCES "uni_codes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "eligibility_rules" ADD CONSTRAINT "eligibility_rules_stream_id_fkey" FOREIGN KEY ("stream_id") REFERENCES "al_streams"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "eligibility_rules" ADD CONSTRAINT "eligibility_rules_admission_year_id_fkey" FOREIGN KEY ("admission_year_id") REFERENCES "admission_years"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "eligibility_rules" ADD CONSTRAINT "eligibility_rules_source_handbook_id_fkey" FOREIGN KEY ("source_handbook_id") REFERENCES "handbook_documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_subject_requirements" ADD CONSTRAINT "course_subject_requirements_eligibility_rule_id_fkey" FOREIGN KEY ("eligibility_rule_id") REFERENCES "eligibility_rules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "course_subject_requirements" ADD CONSTRAINT "course_subject_requirements_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aptitude_requirements" ADD CONSTRAINT "aptitude_requirements_eligibility_rule_id_fkey" FOREIGN KEY ("eligibility_rule_id") REFERENCES "eligibility_rules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "handbook_documents" ADD CONSTRAINT "handbook_documents_admission_year_id_fkey" FOREIGN KEY ("admission_year_id") REFERENCES "admission_years"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "handbook_documents" ADD CONSTRAINT "handbook_documents_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "handbook_extraction_logs" ADD CONSTRAINT "handbook_extraction_logs_handbook_document_id_fkey" FOREIGN KEY ("handbook_document_id") REFERENCES "handbook_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historical_cutoffs" ADD CONSTRAINT "historical_cutoffs_admission_year_id_fkey" FOREIGN KEY ("admission_year_id") REFERENCES "admission_years"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historical_cutoffs" ADD CONSTRAINT "historical_cutoffs_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historical_cutoffs" ADD CONSTRAINT "historical_cutoffs_uni_code_id_fkey" FOREIGN KEY ("uni_code_id") REFERENCES "uni_codes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historical_cutoffs" ADD CONSTRAINT "historical_cutoffs_source_handbook_id_fkey" FOREIGN KEY ("source_handbook_id") REFERENCES "handbook_documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_verification_records" ADD CONSTRAINT "data_verification_records_historical_cutoff_id_fkey" FOREIGN KEY ("historical_cutoff_id") REFERENCES "historical_cutoffs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_verification_records" ADD CONSTRAINT "data_verification_records_handbook_document_id_fkey" FOREIGN KEY ("handbook_document_id") REFERENCES "handbook_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_verification_records" ADD CONSTRAINT "data_verification_records_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
