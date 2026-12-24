# Informes de versiones

En el servidor de Podoi configure REPORTS_ORIGIN (por ejemplo, https://example.com, sin barra final ni ruta), REPORTS_APPS (nombres de aplicaciones separados por comas) y REPORTS_READER_TOKEN (una llave de lectura exclusiva y revocable, limitada a esas aplicaciones). Guarde la llave como secreto. Nunca use la llave de su agente. Sin configuración, el editor sigue funcionando y oculta la opción.

Entre a /admin/informes, elija una aplicación y escriba una versión. Solo al solicitarlo, el servidor consulta informe_leer en /mcp. Crea un borrador en español con los conteos de pedidos y actualizaciones. Revise el texto y publique desde el editor si lo desea. Repetir la consulta para el mismo origen, aplicación y versión abre la entrada existente sin sobrescribirla. Puede seguir editando sin conexión a Rendimiento.

El editor aplica db/migrations/0002_reports.sql al inicializarse. Si su usuario no puede modificar la tabla, aplique el archivo después de la migración inicial con un usuario autorizado. Para probar, use una base desechable en TEST_DATABASE_URL y ejecute node --test tests/reports.mjs después de compilar, con Playwright y Chromium disponibles.
