# UGC Pathfinder — Deployment & Operations Guide

## Environments
- **Development**: Local PostgreSQL 17 (`ugc_pathfinder`), Next.js (`npm run dev`), Python FastAPI (`npm run pdf:dev`).
- **Staging / Production**: Recommended deployment on a managed container platform (e.g., Railway, Render, Fly.io, or AWS ECS/EC2) with Managed PostgreSQL (Supabase/RDS/Neon), HTTPS termination, and private networking between Next.js (`apps/web`) and FastAPI (`apps/pdf-service`).

## Database Migrations & Seeding
```bash
cd apps/web
npx prisma migrate deploy
npm run db:seed
npx tsx prisma/ingest-handbooks.ts
```

## Database Backup & Rollback Plan
1. **Daily Automated Backups**: Run `pg_dump -Fc ugc_pathfinder > backup_$(date +%F).dump` before any migration or handbook ingestion.
2. **Migration Rollback**: Restore from pre-migration `pg_dump` snapshot or revert Prisma migration and redeploy previous container tag.
3. **Zero Data Overwrite**: Historical cut-offs are keyed by `(admission_year_id, district_id, uni_code_id)` and corrections are logged in `data_verification_records` and `audit_logs`.

## Production Readiness Checklist
- [ ] Replace `JWT_SECRET` and `PDF_SERVICE_API_KEY` with 32+ character cryptographic secrets.
- [ ] Set `NODE_ENV=production` and enforce HTTPS (`secure` session cookies enabled automatically).
- [ ] Configure PostgreSQL SSL and restricted network access.
- [ ] Verify `GET /api/health` returns `200 OK` with `database: "connected"`.
- [ ] Change default seeded admin/superadmin passwords immediately after first login.
