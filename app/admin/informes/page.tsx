import StudioNav from "@/components/admin/StudioNav";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { reportSettings, importReport } from "@/lib/reports";
import styles from "../studio.module.css";

async function loadReport(form: FormData) {
  "use server";
  await requireAdmin();
  let id: number;
  try {
    id = await importReport(
      String(form.get("app")),
      form.has("mes") ? String(form.get("mes")) : Number(form.get("version")),
    );
  } catch {
    redirect("/admin/informes?error=1");
  }
  redirect("/admin/posts/" + id + "/edit");
}

export default async function Reports({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdmin();
  const settings = reportSettings();
  if (!settings) notFound();
  return (
    <main className={styles.studio} lang="es">
      <StudioNav current="reports" />
      <h1>Informes</h1>
      <h2>Importar de Rendimiento</h2>
      <article>
        <small>Solo lectura · {settings.origin}</small>
        <h2>Crear un borrador con los datos de una versión</h2>
        <p>
          Elija una versión verificada con pedidos publicados en la Libreta. El
          borrador incluye los conteos. En el editor puede consultar los cambios
          publicados. Si ya la importó, se abrirá su texto sin reemplazarlo.
        </p>
        {(await searchParams).error && (
          <p role="alert">
            No se pudo importar. Compruebe que haya pedidos verificados para la
            versión o el mes, que el servidor admita la consulta y que su llave
            tenga permiso de lectura. Puede seguir escribiendo sin conexión a
            Rendimiento.
          </p>
        )}
        <form action={loadReport}>
          <label>
            Aplicación
            <select name="app">
              {settings.apps.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <label>
            Versión
            <input required type="number" min="1" step="1" name="version" />
          </label>
          <button className={styles.primary}>Abrir en el editor</button>
        </form>
        <p>
          Complete el texto en español y revise las cifras antes de publicar.
          Puede crear la traducción desde Publicaciones.
        </p>
        <h2>Resumen mensual</h2>
        <p>
          Elija un mes en UTC. La Libreta consulta hasta 60 días de ejecuciones
          y las últimas 100 versiones. El informe puede ser parcial. Al volver a
          abrirlo se conserva el borrador original.
        </p>
        <form action={loadReport}>
          <label>
            Aplicación
            <select name="app">
              {settings.apps.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <label>
            Mes del informe
            <input required type="month" name="mes" placeholder="AAAA-MM" />
          </label>
          <button className={styles.primary}>Abrir resumen mensual</button>
        </form>
        <Link href="/admin/posts/new">Escribir desde cero</Link>
      </article>
    </main>
  );
}
