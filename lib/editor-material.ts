// Remove only recognizable report metadata, leaving prose and code intact.
export function withoutReportFigures(source: string) {
  let fence = "";
  return source.split("\n").flatMap(line => {
    const marker = line.trimStart().match(/^`{3,}|^~{3,}/)?.[0];
    if (marker) {
      if (!fence) fence = marker;
      else if (marker.startsWith(fence)) fence = "";
      return [line];
    }
    if (fence) return [line];
    if (/^- Versión \d+ · Pedidos: \d+ · Actualizaciones de dependencias: \d+\s*$/.test(line) ||
        /^Pedidos publicados: \d+\. De ellos, actualizaciones de dependencias: \d+\.\s*$/.test(line) ||
        /^La versión \d+ pasó la verificación\.\s*$/.test(line)) return [];
    return [line.replace(/^(- (?:\*\*[^*]+\*\* )?)Versión \d+ · /, "$1")
      .replace(/^(Título: .+|Fuente: Libreta de .+)(?: · Versión |, versión )\d+\.?$/, "$1")];
  }).join("\n").replace(/^## Datos\n+(?=Fuente: Libreta de )/m, "").trim();
}
