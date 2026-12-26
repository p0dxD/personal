# Informes de versiones

En el servidor de Podoi configure REPORTS_ORIGIN (por ejemplo, https://example.com, sin barra final ni ruta), REPORTS_APPS (nombres de aplicaciones separados por comas) y REPORTS_READER_TOKEN (una llave de lectura exclusiva y revocable, limitada a esas aplicaciones). Guarde la llave como secreto. Nunca use la llave de su agente. Sin configuración, el editor sigue funcionando y oculta la opción.

Entre a /admin/informes, elija una aplicación y escriba una versión. Solo al solicitarlo, el servidor consulta informe_leer en /mcp. Crea un borrador en español con los conteos de pedidos y actualizaciones. Revise el texto y publique desde el editor si lo desea. Repetir la consulta para el mismo origen, aplicación y versión abre la entrada existente sin sobrescribirla. Puede seguir editando sin conexión a Rendimiento.

El editor aplica db/migrations/0002_reports.sql al inicializarse. Si su usuario no puede modificar la tabla, aplique el archivo después de la migración inicial con un usuario autorizado. Para probar, use una base desechable en TEST_DATABASE_URL y ejecute node --test tests/reports.mjs después de compilar, con Playwright y Chromium disponibles.

## Cambios recientes

En un borrador importado, abra **Cambios de la aplicación** (aparece el nombre y la versión) y pulse **Consultar cambios recientes**. El servidor consulta `app_estado` con la misma llave. Filtra la lista de la última semana (hasta 30 entradas de la aplicación) por versión y estado publicado. Solo entrega al editor los títulos distintos de encargos, entradas de la Ruta y actualizaciones de dependencias. La lista puede ser parcial. Un título describe el pedido y puede contener datos privados. Confirme el resultado y quite esos datos antes de usarlo.

Seleccione los títulos, edite su redacción y elija el tipo de cambio. **Añadir al borrador** inserta la selección en «Qué cambió» sin guardar. Si quiere una propuesta, copie el borrador actualizado en el asistente, revise el material y autorice el envío. Sin conexión o sin títulos, siga editando manualmente. El informe de conteos funciona por separado.

## Resumen mensual

Actualice primero Rendimiento con la consulta por mes. En Informes elija la aplicación y el mes UTC y pulse **Abrir resumen mensual**. Se prepara un borrador privado en español con totales y cantidades por versión verificada. Revise las cifras antes de publicar. La Libreta cubre hasta 60 días de ejecuciones y las últimas 100 versiones, por lo que el mes puede quedar incompleto. No se importan títulos históricos.

Volver a abrir el mismo mes conserva la primera copia y sus ediciones, sin actualizar los totales. Si la fuente falla, abra el borrador guardado desde Publicaciones.
