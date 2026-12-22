# UGC Pathfinder — Sri Lanka University Admission Guidance System

**Target Admission Cycle:** 2026/2027  
**Supported Languages:** English, Tamil (`தமிழ்`), Sinhala (`සිංහල`)

UGC Pathfinder is a full-stack educational decision-support platform for Sri Lankan G.C.E. Advanced Level students. It helps students check general and programme-specific admission eligibility, explore state universities and official Uni-Codes, compare their official Z-Score against verified historical district-wise UGC cut-offs, and organize preference lists.

> **Disclaimer:** UGC Pathfinder provides historical admission information and eligibility guidance for educational decision support. Historical cut-off marks are not guarantees of future admission. Final selection is determined by the official University Grants Commission (UGC) admission process.

---

## Core Features

- **3S University Course Finder (2025/2026)**: Evaluates general minimum admission eligibility (UGC Handbook Section 1.2: 3 `'S'` passes in one sitting, max 3 attempts, 30%+ Common General Paper) separately from programme-specific subject/stream/aptitude rules — **without requiring a Z-Score**.
- **Historical Z-Score Comparison**: Optional comparison against verified district-wise UGC cut-offs (`Difference = Student Z-Score − Historical Cut-off`), rendered with an accessible horizontal dot-and-range chart, 4-decimal precision, `NQC` handling, and trilingual explanations.
- **University & Cut-Off Explorer**: Searchable directory of Sri Lankan state universities, degree programmes, Uni-Codes, and historical cut-offs with source handbook and page provenance.
- **Preference List Builder & PDF Export**: Student-controlled ordering of preferred Uni-Codes with multi-list persistence and PDF export.
- **Admin Portal & PDF Ingestion Pipeline**: Upload UGC handbook PDFs, extract Uni-Codes and Section 9 district cut-offs via Python FastAPI + PyMuPDF, review/verify records, manage eligibility rules, and inspect immutable audit logs.

---

## Tech Stack & Repository Structure

```text
├── apps/
│   ├── web/              # Next.js 15 (App Router, TypeScript, Tailwind CSS) + Prisma ORM + REST APIs
│   └── pdf-service/      # Python FastAPI + PyMuPDF + pdfplumber + Tesseract OCR fallback
├── doc/                  # Official UGC Student Handbooks (2024/2025 & 2025/2026)
├── docs/                 # Architecture, API, and Deployment documentation
├── .github/workflows/    # GitHub Actions CI pipeline
└── .env.example          # Environment variable template
```

---

## Quick Start (Local Development)

### 1. Prerequisites
- Node.js 22+
- Python 3.13+
- PostgreSQL 17+

### 2. Environment Setup
```bash
cp .env.example .env
cp .env.example apps/web/.env
```
Update `DATABASE_URL` and `JWT_SECRET` in `.env` and `apps/web/.env`.

### 3. Database Migration, Seeding & Handbook Ingestion
```bash
npm --prefix apps/web install
cd apps/web
npx prisma generate
npx prisma migrate dev
npm run db:seed
npx tsx prisma/ingest-handbooks.ts
npx tsx prisma/seed-2025-2026-rules.ts
```

### 4. Python PDF Extraction Service
```bash
python -m venv apps/pdf-service/.venv
apps/pdf-service/.venv/Scripts/python.exe -m pip install -r apps/pdf-service/requirements.txt
npm run pdf:dev
```

### 5. Start Web Application
```bash
npm run dev
```
Open `http://localhost:3000` (and `http://localhost:3000/course-finder`).

---

## Running Tests

### Web Unit Tests (Vitest)
```bash
npm --prefix apps/web run test
```

### PDF Service Tests (Pytest)
```bash
PYTHONPATH=apps/pdf-service python -m pytest apps/pdf-service/tests/ -v
```

### Production Build Check
```bash
npm --prefix apps/web run build
```

---

## Documentation
- [Audit & Architecture](docs/AUDIT_AND_ARCHITECTURE.md)
- [REST API Reference](docs/API.md)
- [Deployment & Operations Guide](docs/DEPLOYMENT.md)
