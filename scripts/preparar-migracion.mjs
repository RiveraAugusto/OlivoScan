import { readFile, mkdir, writeFile, chmod } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
export const backupSchema = 'olivoscan_respaldo_20261130'

export function buildMigration(source) {
  if (!/\bbegin;/i.test(source) || !/commit;\s*$/i.test(source)) {
    throw new Error('La migración original debe tener una transacción completa.')
  }
  const migration = source.replace(/\bbegin;/i, '').replace(/commit;\s*$/i, '')
  const tables = ['usuarios', 'analisis', 'notificaciones', 'plagas_catalogo']
  const newColumns = {
    usuarios: ['gestionar_catalogo'],
    analisis: [
      'parcela_id',
      'olivo_id',
      'imagen_public_id',
      'imagen_privada',
      'estado_diagnostico',
      'advertencias_imagen',
      'procesamiento_imagen',
      'eliminado_en',
    ],
    notificaciones: ['solicitud_id'],
    plagas_catalogo: [],
  }
  return `-- OlivoScan: actualización de la primera etapa con copia lógica privada.
-- Ejecutar una sola vez en el proyecto elegido. No crea cuentas ni cambia contraseñas.
begin;
set local lock_timeout = '5s';
do $$ begin
  if to_regclass('public.parcelas') is not null or exists (
    select 1 from information_schema.columns where table_schema='public' and table_name='usuarios' and column_name='gestionar_catalogo'
  ) then raise exception 'La primera etapa ya está presente o parcialmente aplicada. Revisar antes de continuar.'; end if;
  if exists(select 1 from pg_namespace where nspname='${backupSchema}') then
    raise exception 'Ya existe el respaldo previo. No se sobrescribió.';
  end if;
end $$;
lock table public.usuarios,public.analisis,public.notificaciones,public.plagas_catalogo in share row exclusive mode;
create schema ${backupSchema};
revoke all on schema ${backupSchema} from public,anon,authenticated,service_role;
${tables.map((t) => `create table ${backupSchema}.${t} as table public.${t};`).join('\n')}
create table ${backupSchema}.estructura as select
  now() as creado_en,
  (select jsonb_agg(to_jsonb(c)) from information_schema.columns c where table_schema='public') as columnas,
  (select jsonb_agg(jsonb_build_object('tabla',conrelid::regclass::text,'nombre',conname,'definicion',pg_get_constraintdef(oid))) from pg_constraint where connamespace='public'::regnamespace) as restricciones,
  (select jsonb_agg(to_jsonb(p)) from pg_policies p where schemaname='public') as politicas,
  (select jsonb_agg(to_jsonb(i)) from pg_indexes i where schemaname='public') as indices,
  (select jsonb_agg(jsonb_build_object('definicion',pg_get_functiondef(oid))) from pg_proc where pronamespace='public'::regnamespace and prokind='f') as funciones,
  (select jsonb_agg(jsonb_build_object('tabla',tgrelid::regclass::text,'definicion',pg_get_triggerdef(oid))) from pg_trigger where not tgisinternal and tgrelid in (select oid from pg_class where relnamespace='public'::regnamespace)) as triggers,
  (select jsonb_agg(to_jsonb(p)) from information_schema.table_privileges p where table_schema='public') as permisos,
  (select jsonb_agg(to_jsonb(p)) from information_schema.column_privileges p where table_schema='public') as permisos_columnas;
revoke all on all tables in schema ${backupSchema} from public,anon,authenticated,service_role;
${tables
  .concat('estructura')
  .map((t) => `alter table ${backupSchema}.${t} enable row level security;`)
  .join('\n')}

${migration}

-- Comparar todos los campos originales; ante cualquier diferencia se revierte todo.
do $$ begin
${tables
  .map((t) => {
    const remove = newColumns[t].length
      ? ` - array[${newColumns[t].map((c) => `'${c}'`).join(',')}]::text[]`
      : ''
    return `  if exists(select 1 from (
    (select to_jsonb(a)${remove} as fila from public.${t} a except select to_jsonb(b) from ${backupSchema}.${t} b)
    union all
    (select to_jsonb(b) from ${backupSchema}.${t} b except select to_jsonb(a)${remove} from public.${t} a)
  ) diferencias) or (select count(*) from public.${t}) <> (select count(*) from ${backupSchema}.${t}) then
    raise exception 'No se conservaron exactamente los registros originales de ${t}.';
  end if;`
  })
  .join('\n')}
end $$;
commit;
select 'Primera etapa aplicada; registros originales conservados' as resultado,
  '${backupSchema}' as respaldo_logico_privado,
  (select count(*) from public.usuarios) as usuarios,
  (select count(*) from public.analisis) as analisis,
  (select count(*) from public.notificaciones) as notificaciones,
  (select count(*) from public.plagas_catalogo) as fichas;
`
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const source = await readFile(
    path.join(root, 'supabase/migrations/20261125000100_primera_etapa.sql'),
    'utf8',
  )
  const directory = path.join(root, 'supabase/operaciones-locales')
  await mkdir(directory, { recursive: true, mode: 0o700 })
  const destination = path.join(directory, 'primera-etapa-con-respaldo.sql')
  await writeFile(destination, buildMigration(source), { mode: 0o600 })
  await chmod(destination, 0o600)
  console.log('Operación preparada; no se conectó ni modificó ninguna base: ' + destination)
}
