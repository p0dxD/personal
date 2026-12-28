# Publicaciones privadas

En el pie del sitio, elija **Editor privado** e inicie sesión. El menú superior incluye **Publicaciones**, **Nueva entrada**, **Informes** y **Salir**. Informes aparece al configurar la integración. Guarde su borrador antes de cambiar de pantalla.

Inicie sesión en `/admin`. En **Nueva entrada**, elija el idioma y la sección. La bitácora sugiere cuatro encabezados y los tutoriales empiezan en blanco. Cada dirección debe ser única y se conserva después de crear la entrada. Pulse **Guardar borrador y revisar** para conservar el texto en privado. Lea la vista previa, marque la casilla y elija **Publicar esta revisión**.

Use **Crear versión en inglés** o **Crear versión en español** para asociar la traducción. Cada idioma tiene su propia dirección, borrador y aprobación. Si edita una entrada publicada, sus lectores seguirán viendo la versión aprobada. Una pestaña desactualizada no puede aprobar una revisión posterior. Copie sus cambios antes de volver a cargar el formulario si recibe ese aviso. **Retirar del sitio** oculta solo ese idioma y conserva el borrador. Solo se pueden eliminar entradas retiradas o sin publicar.

## Base de datos y actualizaciones {#database-and-upgrades}

Use PostgreSQL 13 o posterior. Inicie una base nueva con `db/schema.sql`. Las entradas previas conservan su dirección y se clasifican como notas de bitácora en inglés. La primera solicitud autorizada del editor aplica `db/migrations/0001_editor.sql` con un bloqueo por transacción. Si la cuenta del sitio no puede modificar el esquema, ejecute el archivo como propietario antes de desplegar y permita que la cuenta del sitio lea y escriba en `post_drafts`. El sitio anterior puede seguir leyendo las entradas. Realice los cambios en el editor nuevo cuando termine la actualización. Si regresa a una versión anterior, conserve ambas tablas. El editor usa la base de Podoi y la configuración de acceso existente. Funciona sin conexión a Rendimiento.

## Verificación local {#local-verification}

Use una base desechable con permiso para crear esquemas. Configure `TEST_DATABASE_URL` para esa base y ejecute los [comandos de prueba](editor.md#local-verification). La prueba usa el puerto local 35204 y un esquema temporal que elimina al terminar. Comprueba una publicación existente, la edición de tutoriales, el acceso anónimo, la separación de idiomas, la aprobación y el retiro.

## Pruebas en Rendimiento

El paso obligatorio de pruebas ejecuta `sh tests/ci.sh` en la imagen de Playwright indicada en rendimiento.yaml. Usa Linux x64, PostgreSQL temporal por socket local y servicios simulados. Incluye las pruebas de asistencia e informes cuando están presentes en la rama.

En la página pública, el título de la entrada es el único encabezado principal. Si el Markdown comienza con el mismo título se omite esa repetición. Las listas con guiones bajo «Qué cambió» se presentan numeradas. El tiempo de lectura se estima con 220 palabras por minuto.
