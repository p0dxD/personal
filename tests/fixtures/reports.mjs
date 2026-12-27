// The fixture never sends a token over the network.
const original = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const address = typeof input === "string" ? input : (input.url ?? input.href);
  if (address !== "https://reports.example.com/mcp")
    return original(input, init);
  const req = new Request(input, init);
  const { method, params, id } = await req.json();
  if (
    req.headers.get("authorization") !==
      "Bearer " + process.env.REPORTS_READER_TOKEN ||
    method !== "tools/call" ||
    params.name !== "informe_leer" ||
    params.arguments.app !== "shop" ||
    req.redirect !== "error"
  )
    return new Response(null, { status: 403 });
  const titles =
    params.arguments.titulos === true
      ? {
          titulos: [
            { version: 14, titulo: "Nuevo buscador" },
            { version: 14, titulo: "Nuevo buscador" },
            { version: 14, titulo: "![oculto](https://example.com/test)" },
            { version: 13, titulo: "Otra versión" },
            { version: 99, titulo: "Fuera del mes" },
          ],
        }
      : {};
  if (params.arguments.mes) {
    const mes = params.arguments.mes;
    return Response.json({
      jsonrpc: "2.0",
      id,
      result: {
        structuredContent: {
          ...titles,
          mes,
          pedidos: mes === "2026-02" ? 99 : 3,
          actualizaciones: 1,
          versiones: [
            { version: 13, pedidos: 1, actualizaciones: 1 },
            { version: 14, pedidos: 2, actualizaciones: 0 },
          ],
          title: "Never display remote text",
        },
      },
    });
  }
  const version = params.arguments.version;
  if (version === 99) throw Error("offline");
  return Response.json({
    jsonrpc: "2.0",
    id,
    result: {
      structuredContent: {
        ...titles,
        version,
        pedidos: 1,
        actualizaciones: version === 98 ? 2 : 0,
        title: "Never display remote text",
      },
    },
  });
};
