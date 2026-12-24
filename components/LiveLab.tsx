import { getLiveStats, type ClusterNode, type LiveStats, type ReleaseEvent } from "@/lib/rendimiento";
import { DeployBars, UptimeLegend, UptimeStrip } from "./live/charts";

// "Live from the home lab": real numbers from the cluster this site runs on,
// published by rendimiento.ai. Left out entirely if they cannot be fetched.

function minutes(sec: number) {
  if (!sec) return "—";
  return sec < 90 ? `${Math.round(sec)} s` : `${(sec / 60).toFixed(1)} min`;
}

function pct(v?: number, digits = 2) {
  if (v === undefined || v === null) return "—";
  return v >= 0.99995 ? "100%" : `${(v * 100).toFixed(digits)}%`;
}

function ago(iso: string, es: boolean) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  const fmt = new Intl.RelativeTimeFormat(es ? "es-MX" : "en-US", { style: "short" });
  if (s < 90) return es ? "ahora" : "just now";
  if (s < 3600) return fmt.format(-Math.round(s / 60), "minute");
  if (s < 86400) return fmt.format(-Math.round(s / 3600), "hour");
  return fmt.format(-Math.round(s / 86400), "day");
}

function gb(bytes: number) {
  return `${(bytes / 2 ** 30).toFixed(bytes < 10 * 2 ** 30 ? 1 : 0)} GB`;
}

function hardware(n: ClusterNode) {
  if (n.gpus) return "NVIDIA Jetson Orin Nano · GPU";
  return `Raspberry Pi 4 · ${Math.round(n.memBytes / 2 ** 30)} GB`;
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="lab-card min-w-0 rounded-2xl p-3 sm:p-5">
      <div className="text-xs text-[#423d54]">{label}</div>
      <div className="mt-1 text-2xl font-bold text-[#211b40] sm:text-3xl">{value}</div>
      <div className="mt-1 text-xs text-[#423d54]">{note}</div>
    </div>
  );
}

function Meter({ label, used, total, fmt }: { label: string; used?: number; total: number; fmt: (n: number) => string }) {
  if (used === undefined) return null;
  const p = Math.min(100, (used / total) * 100);
  const color = p >= 85 ? "#bc6400" : "#186fa0";
  return (
    <div>
      <div className="flex justify-between text-xs">
        <span className="text-[#423d54]">{label}</span>
        <span className="tabular-nums text-[#423d54]">{fmt(used)} / {fmt(total)}</span>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-[#186fa0]/15" role="meter" aria-label={label} aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full" style={{ width: `${Math.max(p, 2)}%`, background: color }} />
      </div>
    </div>
  );
}

function releaseLine(e: ReleaseEvent, es: boolean) {
  if (e.rollbackOf && e.automatic) return { icon: "↩", tone: "text-[#8c4c00]", text: es ? `se restauró la versión #${e.rollbackOf} automáticamente` : `rolled back to #${e.rollbackOf} automatically` };
  if (e.rollbackOf) return { icon: "↩", tone: "text-[#423d54]", text: es ? `se restauró la versión #${e.rollbackOf}` : `rolled back to #${e.rollbackOf}` };
  switch (e.verifyStatus) {
    case "passed": return { icon: "✓", tone: "text-[#05665d]", text: es ? "desplegada · verificada" : "deployed · verified" };
    case "failed": return { icon: "✕", tone: "text-[#981739]", text: es ? "falló la verificación · se restauró la versión anterior" : "failed verification · rolled back" };
    case "verifying": return { icon: "●", tone: "text-[#17629a]", text: es ? "en despliegue · verificando" : "deploying · verifying now" };
  }
  return { icon: "●", tone: "text-[#423d54]", text: es ? "desplegada" : "deployed" };
}

export default async function LiveLab({ es = false }: { es?: boolean }) {
  const t = (en: string, mx: string) => es ? mx : en;
  const s: LiveStats | null = await getLiveStats();
  if (!s) return null;
  const d = s.delivery30d;
  const sites = s.sites;
  const up = sites.filter((x) => x.up).length;
  const withMonth = sites.filter((x) => x.uptime30d !== undefined && x.uptime30d !== null);
  const avg30 = withMonth.length ? withMonth.reduce((a, x) => a + (x.uptime30d ?? 0), 0) / withMonth.length : undefined;
  const buildRate = d.builds ? d.buildsSucceeded / d.builds : undefined;
  const nodes = [...s.cluster.nodes].sort((a, b) => (a.role === b.role ? a.label.localeCompare(b.label, undefined, { numeric: true }) : a.role === "control-plane" ? -1 : 1));
  // Daily cells once there are two weeks of history; hourly until then.
  const historyDays = Math.max(0, ...sites.map((x) => x.daily.filter((c) => c.uptime !== undefined && c.uptime !== null).length));
  const hourly = historyDays < 14 && sites.every((x) => x.hourly?.length);
  const updated = new Date(s.generatedAt).toLocaleTimeString(es ? "es-MX" : "en-US", { hour: "numeric", minute: "2-digit", timeZone: s.timeZone, timeZoneName: "short" });

  return (
    <section id="live" className="relative mx-auto my-10 max-w-5xl rounded-3xl bg-[#fff8eb] px-3 py-10 text-[#211b40] sm:px-6">
      <div className="mb-8 text-center">
        <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#05746b] bg-[#a9f0e5] px-4 py-1 text-xs font-semibold uppercase tracking-widest text-[#05574f]">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#05746b] opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#05746b]" />
          </span>
          {t("Live", "En vivo")}
        </span>
        <h2 className="text-4xl font-bold font-serif text-[#211b40]">{t("Live from the Home Lab", "Mi laboratorio en casa")}</h2>
        <p className="mx-auto mt-3 max-w-xl text-[#423d54]">
          {t("Every minute, these measurements from the cluster hosting this site are published by", "Cada minuto se publican las mediciones del clúster de este sitio en")}{" "}
          <a href="https://github.com/rendimiento-ai/rendimiento" target="_blank" rel="noopener noreferrer" className="text-[#b40050] underline hover:text-[#8d154d]">rendimiento.ai</a>,
          {t("the CI/CD platform I built. Updated", "la plataforma de integración y despliegue que desarrollé. Actualización de las")} {updated}.
        </p>
      </div>

      <div className="lab-stats mb-6 grid grid-cols-2 gap-4 md:grid-cols-3">
        <Stat label={t("Sites online", "Sitios en línea")} value={`${up} / ${sites.length}`} note={t("checked every minute", "revisión cada minuto")} />
        <Stat label={t("Uptime, last 30 days", "Disponibilidad en 30 días")} value={pct(avg30)} note={t("average of the public sites", "promedio de sitios públicos")} />
        <Stat label={t("Deploys, last 30 days", "Despliegues en 30 días")} value={String(d.deploys)} note={t(`across ${d.activeApps} apps`, `en ${d.activeApps} aplicaciones`)} />
        <Stat label={t("Push to live", "Tiempo hasta publicar")} value={minutes(d.medianLeadSec)} note={t("typical, from git push to release", "mediana desde el envío del código")} />
        <Stat label={t("Builds succeeding", "Compilaciones exitosas")} value={buildRate === undefined ? "—" : `${Math.round(buildRate * 100)}%`} note={t(`${d.buildsSucceeded} of ${d.builds} on main`, `${d.buildsSucceeded} de ${d.builds} en main`)} />
        <Stat label={t("Bad releases caught", "Versiones con fallas")} value={String(d.autoRollbacks)} note={t("rolled back automatically", "reversiones automáticas")} />
      </div>

      <div className="mb-6 grid gap-6 md:grid-cols-5">
        <div className="lab-card min-w-0 rounded-2xl p-4 sm:p-6 md:col-span-3">
          <div className="mb-5 flex items-baseline justify-between">
            <h3 className="font-semibold text-[#211b40]">{t("Deploys per day", "Despliegues por día")}</h3>
            <span className="text-xs text-[#423d54]">{d.deploys} {t("in 30 days", "en 30 días")}</span>
          </div>
          <DeployBars es={es} days={d.deploysPerDay} />
          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-[#211b40]/25 pt-5">
            <div>
              <div className="text-xl font-semibold text-[#211b40]">{minutes(d.medianBuildSec)}</div>
              <div className="text-xs text-[#423d54]">{t("typical build, test to image", "mediana de las pruebas a la imagen")}</div>
            </div>
            <div>
              <div className="text-xl font-semibold text-[#211b40]">{d.verified}</div>
              <div className="text-xs text-[#423d54]">{t("releases verified live", "versiones verificadas en producción")}</div>
            </div>
            <div>
              <div className="text-xl font-semibold text-[#211b40]">{d.incidents ? minutes(d.meanRecoverySec) : "—"}</div>
              <div className="text-xs text-[#423d54]">{d.incidents} {d.incidents === 1 ? t("outage", "interrupción") : t("outages", "interrupciones")}, {t("mean recovery", "recuperación promedio")}</div>
            </div>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[#423d54]">
            {t("Each change is tested and monitored after deployment. If a release breaks a site, the previous version is restored automatically.", "Cada cambio se prueba y se vigila después del despliegue. Si una versión interrumpe el servicio, se restaura automáticamente la anterior.")}
          </p>
        </div>
        <div className="lab-card min-w-0 rounded-2xl p-4 sm:p-6 md:col-span-2">
          <h3 className="mb-4 font-semibold text-[#211b40]">{t("Recent releases", "Versiones recientes")}</h3>
          <ul className="space-y-2.5">
            {s.recent.slice(0, 8).map((e) => {
              const l = releaseLine(e, es);
              return (
                <li key={`${e.app}-${e.number}`} className="flex items-start gap-2.5 text-sm">
                  <span className={`mt-px w-4 text-center ${l.tone}`} aria-hidden>{l.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="text-[#211b40]">{e.app}</span> <span className="text-[#423d54]">#{e.number}</span>
                    <span className="block text-xs text-[#423d54]">{l.text} · {ago(e.at, es)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="lab-card mb-6 rounded-2xl p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
          <h3 className="font-semibold text-[#211b40]">{t("Sites", "Sitios")}</h3>
          <UptimeLegend es={es} />
        </div>
        <div className="space-y-5">
          {sites.map((x) => (
            <div key={`${x.app}-${x.service}`}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: x.up ? "#05746b" : "#ba254a" }} aria-hidden />
                  <a href={x.url} target="_blank" rel="noopener noreferrer" className="font-medium break-all text-[#211b40] hover:text-[#8d154d]">
                    {x.url.replace("https://", "")}
                  </a>
                  <span className={`text-xs ${x.up ? "text-[#05665d]" : "text-[#981739]"}`}>{x.up ? t("Up", "En línea") : t("Down", "Sin servicio")}</span>
                </div>
                <div className="flex gap-4 text-xs tabular-nums text-[#423d54]">
                  <span>{pct(x.uptime30d)} <span className="text-[#423d54]">30 d</span></span>
                  <span>{x.p50Ms ? `${x.p50Ms} ms` : "—"} <span className="text-[#423d54]">{t("typical", "mediana")}</span></span>
                </div>
              </div>
              <UptimeStrip es={es} cells={hourly ? x.hourly : x.daily} hourly={hourly} label={x.url} />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between gap-3 text-[11px] text-[#423d54]">
          <span>{hourly ? t("48 hours ago", "Hace 48 horas") : t("90 days ago", "Hace 90 días")}</span>
          <span>{hourly ? t("Now, by the hour (90-day view after two weeks of history)", "Ahora, por hora (vista de 90 días al reunir dos semanas de datos)") : t("today", "hoy")}</span>
        </div>
      </div>

      <div className="lab-card min-w-0 rounded-2xl p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-semibold text-[#211b40]">{t("The cluster", "El clúster")}</h3>
          <span className="text-xs text-[#423d54]">{nodes.length} {t("nodes", "nodos")} · {s.cluster.pods} pods · {s.cluster.apps} {t("apps", "aplicaciones")}</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {nodes.map((n) => (
            <div key={n.label} className="rounded-xl border border-[#211b40]/25 bg-[#fff8eb] p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium capitalize text-[#211b40]">{es ? n.label.replace(/control plane/i, "plano de control").replace(/worker/i, "nodo de trabajo") : n.label}</span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] ${n.ready ? "bg-[#a9f0e5] text-[#05574f]" : "bg-[#ffc2d7] text-[#981739]"}`}>
                  {n.ready ? t("Ready", "Listo") : t("Not ready", "No disponible")}
                </span>
              </div>
              <div className="mt-1 text-xs text-[#423d54]">{hardware(n)} · {n.pods} pods</div>
              <div className="mt-3 space-y-2.5">
                <Meter label="CPU" used={n.cpuUsed} total={n.cpuCores} fmt={(v) => `${v.toFixed(v < 10 ? 1 : 0)} ${t("cores", "núcleos")}`} />
                <Meter label={t("Memory", "Memoria")} used={n.memUsed} total={n.memBytes} fmt={gb} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
