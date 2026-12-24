// Preserve omitted web references independently of the model. Numeric
// differences are review cues, never a claim that a figure is verified.
const links = /https?:\/\/[^\s<>"'\]]+[^\s<>"'\]).,;:!?]/gi;
const figures = (value: string) => new Set(
  value.replace(links, "").match(/\d+(?:[.,]\d+)*%?/g) ?? []
);

export function reviewEvidence(source: string, proposal: string, language: "es" | "en") {
  const references = new Set(source.match(links) ?? []);
  const returned = new Set(proposal.match(links) ?? []);
  const missing = [...references].filter(url => !returned.has(url));
  const warnings: string[] = [];
  if (missing.length) {
    proposal += "\n\n## " + (language === "es" ? "Fuentes" : "Sources") +
      "\n\n" + missing.map(url => "- <" + url + ">").join("\n");
    warnings.push("Se añadieron al final las fuentes web omitidas. Revise también las referencias sin enlace.");
  }
  if ([...returned].some(url => !references.has(url))) {
    warnings.push("La propuesta agrega enlaces. Verifique los destinos antes de usarlos.");
  }
  const before = figures(source);
  const after = figures(proposal);
  const omitted = [...before].filter(value => !after.has(value));
  const added = [...after].filter(value => !before.has(value));
  if (!before.size) warnings.push("El material no contiene cifras. Confirme los datos que hagan falta.");
  if (omitted.length) warnings.push("Cifras ausentes en la propuesta: " + omitted.join(", "));
  if (added.length) warnings.push("Cifras sin respaldo en el material: " + added.join(", "));
  return { proposal, warnings };
}
