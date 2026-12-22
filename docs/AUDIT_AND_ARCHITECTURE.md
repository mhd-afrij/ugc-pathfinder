# UGC Pathfinder — Phase 1 Audit & Phase 2 Architecture Report

## 1. Repository Audit Findings

### Existing Workspace State
- **Repository Status**: Newly initialized Git repository; created feature branch `feat/ugc-pathfinder-system`.
- **Existing Codebase**: None (greenfield build). No prior frontend, backend, or database files existed.
- **Supplied Source Documents (`doc/`)**:
  1. `doc/student_handbook_english (1).pdf` (5.88 MB, 208 pages)
     - **Identified Academic Year**: **2024/2025** (UGC Sri Lanka).
     - **Text Layer**: Selectable text layer present.
     - **Section 9 (p. 171–182 / PDF p. 178–189)**: Contains verified previous-year cut-off marks for **Academic Year 2023/2024** (based on G.C.E. A/L Examination 2023 after re-scrutiny) across 25 districts and Uni-Codes.
  2. `doc/student_handbook_english.pdf` (14.96 MB, 210 pages)
     - **Identified Academic Year**: **2025/2026** (based on G.C.E. A/L Examination 2025).
     - **Text Layer**: Unavailable / image-based or custom encoding; requires PyMuPDF rendering + OCR/structured extraction pipeline.
- **Local Runtime Environment**:
  - Node.js v26.15.1, npm 12.2.3
  - Python 3.13.17 (FastAPI, Pydantic, Uvicorn, Pillow installed; PyMuPDF/pdfplumber/pandas/pytesseract to be installed in `apps/pdf-service/.venv`)
  - PostgreSQL 17.12 (`postgresql-x64-17` running locally; `ugc_pathfinder` database created)
  - Tesseract binary: not currently on PATH (pipeline supports Tesseract when installed, plus PyMuPDF native text/table extraction and manual verification queue).

### Key Domain & Compliance Observations from UGC Handbooks
1. **25 Official Districts**: Colombo, Gampaha, Kalutara, Matale, Kandy, Nuwara Eliya, Galle, Matara, Hambantota, Jaffna, Kilinochchi, Mannar, Mullaitivu, Vavuniya, Trincomalee, Batticaloa, Ampara, Puttalam, Kurunegala, Anuradhapura, Polonnaruwa, Badulla, Monaragala, Kegalle, Ratnapura.
2. **Cut-off Values & Special Markers**:
   - Numeric Z-Scores (4 decimal places, can be negative in some districts/courses).
   - `NQC` = No Qualified Candidates (must be stored as a distinct enum/status, never `0` or omitted).
   - `*` = Selection 100% on All-Island Merit Basis (e.g., Arts).
   - `#` = Subject-oriented Practical Tests / Aptitude Tests conducted.
3. **Strict Separation**: Eligibility rules (stream, subject combinations, minimum grades, aptitude tests) are strictly separate from historical Z-Score comparisons (`Student Z-Score - Historical Cut-off`). No admission probabilities or guarantees are ever computed.

---

## 2. System Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                        Next.js App (apps/web)                        │
│  - App Router UI (English, Tamil, Sinhala i18n)                      │
│  - Public Pages, Student Portal, Admin Dashboard                     │
│  - REST API Routes (/api/*) + Zod Validation + RBAC Middleware       │
│  - Eligibility Engine & Historical Z-Score Comparison Engine         │
└───────────────────────────────┬──────────────────┬───────────────────┘
                                │ Prisma ORM       │ HTTP + API Key
                                ▼                  ▼
┌─────────────────────────────────────┐  ┌─────────────────────────────┐
│        PostgreSQL 17 Database       │  │  Python FastAPI Service     │
│  - 27 Normalized Relational Tables  │  │  (apps/pdf-service)         │
│  - Audit Logs & Data Provenance     │  │  - PyMuPDF + pdfplumber     │
│  - Migrations & Seeded Reference    │  │  - OCR Fallback & Pandas    │
└─────────────────────────────────────┘  └─────────────────────────────┘
```

### Roles & Access Control (RBAC)
- `PUBLIC`: Browse published universities, programmes, historical cut-offs, methodology, FAQ.
- `STUDENT`: Profile, A/L results, eligibility checks, Z-Score comparisons, saved programmes, preference lists, PDF export.
- `ADMIN`: University/programme/Uni-Code CRUD, eligibility rules, handbook upload & extraction review, cut-off verification & publication, student management.
- `SUPER_ADMIN`: Admin account management, roles/permissions, system settings, full audit log review.

---

## 3. Phased Implementation Roadmap
1. **Phase 1 & 2**: Repository audit, architecture, PostgreSQL + Prisma schema (27 entities), migrations, seed reference data.
2. **Phase 3**: Python FastAPI PDF extraction service + extraction of supplied 2024/2025 & 2025/2026 UGC handbooks into staging/verification records.
3. **Phase 4**: Core business logic — Rules-based Eligibility Engine & Historical Z-Score Analyzer.
4. **Phase 5**: Student Platform — Auth, Profile, Eligibility Checker, University Explorer, Z-Score Comparison (Recharts), Preference List Builder + PDF Export.
5. **Phase 6**: Admin Platform — Overview, University/Programme/Uni-Code CRUD, Eligibility Rules, Handbook Upload & Verification Queue, Audit Logs, Settings.
6. **Phase 7**: Multilingual UI — Full English, Tamil (`தமிழ்`), Sinhala (`සිංහල`) switcher and translations.
7. **Phase 8 & 9**: Automated backend/frontend/integration tests, CI/CD, API/DB/Deployment docs, production readiness checklist.
