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
  const version = params.arguments.version;
  if (version === 99) throw Error("offline");
  return Response.json({
    jsonrpc: "2.0",
    id,
    result: {
      structuredContent: {
        version,
        pedidos: 1,
        actualizaciones: version === 98 ? 2 : 0,
        title: "Never display remote text",
      },
    },
  });
};
