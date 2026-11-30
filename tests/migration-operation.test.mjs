import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'
import { describe, it, expect } from 'vitest'
import { buildMigration, backupSchema } from '../scripts/preparar-migracion.mjs'

async function initialDatabase() {
  const db = new PGlite()
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}',created_at timestamptz default now());
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to authenticated,service_role;
    grant execute on function auth.uid() to authenticated,service_role;
  `)
  await db.exec(
    await readFile(
      new URL('../supabase/migrations/20261103000100_inicializar_olivoscan.sql', import.meta.url),
      'utf8',
    ),
  )
  await db.exec(`
    insert into auth.users(id,email) values('10000000-0000-4000-8000-000000000001','campo@example.test');
    insert into public.analisis(usuario_id,imagen_url,plaga_detectada,confianza,severidad,notas)
    values('10000000-0000-4000-8000-000000000001','https://legacy.example.test/image.jpg','Hoja Sana',85,'leve','Observación original');
    insert into public.notificaciones(usuario_id,mensaje) values('10000000-0000-4000-8000-000000000001','Mensaje original');
  `)
  return db
}
const migration = await readFile(
  new URL('../supabase/migrations/20261125000100_primera_etapa.sql', import.meta.url),
  'utf8',
)

describe('Operación de actualización con respaldo privado', () => {
  it('conserva los datos y protege el respaldo incluso del rol de servicio', async () => {
    const db = await initialDatabase()
    try {
      await db.exec(buildMigration(migration))
      const counts = await db.query(
        `select (select count(*) from ${backupSchema}.usuarios)::int as usuarios,(select count(*) from ${backupSchema}.analisis)::int as analisis,(select count(*) from ${backupSchema}.plagas_catalogo)::int as fichas`,
      )
      expect(counts.rows[0]).toEqual({ usuarios: 1, analisis: 1, fichas: 5 })
      const original = await db.query(
        'select notas,plaga_detectada,estado_diagnostico from public.analisis',
      )
      expect(original.rows[0]).toEqual({
        notas: 'Observación original',
        plaga_detectada: 'Hoja Sana',
        estado_diagnostico: 'sano',
      })
      for (const role of ['anon', 'authenticated', 'service_role']) {
        const allowed = await db.query(
          `select has_schema_privilege($1,$2,'USAGE') as schema_access,has_table_privilege($1,$3,'SELECT') as table_access`,
          [role, backupSchema, backupSchema + '.usuarios'],
        )
        expect(allowed.rows[0]).toEqual({ schema_access: false, table_access: false })
      }
      await expect(db.exec(buildMigration(migration))).rejects.toThrow(
        'La primera etapa ya está presente',
      )
      await db.exec('rollback')
      expect((await db.query('select count(*)::int as n from public.analisis')).rows[0].n).toBe(1)
    } finally {
      await db.close()
    }
  })
  it('revierte copia y cambios si falla la comprobación de conservación', async () => {
    const db = await initialDatabase()
    try {
      const invalid = migration.replace(
        /commit;\s*$/i,
        "update public.analisis set notas='Cambio inesperado';\ncommit;",
      )
      await expect(db.exec(buildMigration(invalid))).rejects.toThrow(
        'No se conservaron exactamente los registros originales de analisis',
      )
      await db.exec('rollback')
      expect((await db.query('select notas from public.analisis')).rows[0].notas).toBe(
        'Observación original',
      )
      expect(
        (
          await db.query(
            "select to_regclass('public.parcelas') as nueva, to_regnamespace($1) as respaldo",
            [backupSchema],
          )
        ).rows[0],
      ).toEqual({ nueva: null, respaldo: null })
    } finally {
      await db.close()
    }
  })
})
