import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "users" ALTER COLUMN "phone" DROP NOT NULL;
  ALTER TABLE "users" ALTER COLUMN "company_id" DROP NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "users" ALTER COLUMN "phone" SET NOT NULL;
  ALTER TABLE "users" ALTER COLUMN "company_id" SET NOT NULL;`)
}
