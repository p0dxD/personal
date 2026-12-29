# Publicaciones privadas

En el pie del sitio, elija **Editor privado** e inicie sesión. El menú superior incluye **Publicaciones**, **Nueva entrada**, **Informes** y **Salir**. Informes aparece al configurar la integración. Guarde su borrador antes de cambiar de pantalla.

Inicie sesión en `/admin`. En **Nueva entrada**, elija el idioma y la sección. La bitácora sugiere cuatro encabezados y los tutoriales empiezan en blanco. Cada dirección debe ser única y se conserva después de crear la entrada. Pulse **Guardar borrador y revisar** para conservar el texto en privado. Lea la vista previa, marque la casilla y elija **Publicar esta revisión**.

Use **Crear versión en inglés** o **Crear versión en español** para asociar la traducción. Cada idioma tiene su propia dirección, borrador y aprobación. Si edita una entrada publicada, sus lectores seguirán viendo la versión aprobada. Una pestaña desactualizada no puede aprobar una revisión posterior. Copie sus cambios antes de volver a cargar el formulario si recibe ese aviso. **Retirar del sitio** oculta solo ese idioma y conserva el borrador. Solo se pueden eliminar entradas retiradas o sin publicar.

## Historial de revisiones {#revision-history}

Abra **Publicaciones → Historial** en el idioma deseado. Elija una revisión por fecha UTC y título. Revise la portada, el texto, las etiquetas y el resumen. Puede desplegar el texto actual para comparar. Marque la confirmación y pulse **Restaurar como borrador**. Se conserva la revisión que acaba de reemplazar. La publicación visible y la traducción se mantienen hasta que apruebe cambios en cada idioma. Si otra pestaña modificó la entrada, revise la versión actual antes de repetir la operación.

El historial incluye los cambios guardados en el servidor a partir de esta actualización. No recupera textos perdidos antes de instalarla. Si ya existían una publicación y un borrador distintos, se conserva la publicación previa como referencia inicial. Las copias automáticas del navegador se recuperan por separado. Eliminar definitivamente la entrada borra también su historial en ese idioma.

El editor aplica `db/migrations/0004_history.sql` después de la migración de portadas. Si la cuenta no puede crear tablas, aplíquela con la cuenta propietaria. Incluya la tabla en las copias de seguridad.

## Base de datos y actualizaciones {#database-and-upgrades}

Use PostgreSQL 13 o posterior. Inicie una base nueva con `db/schema.sql`. Las entradas previas conservan su dirección y se clasifican como notas de bitácora en inglés. La primera solicitud autorizada del editor aplica `db/migrations/0001_editor.sql` con un bloqueo por transacción. Si la cuenta del sitio no puede modificar el esquema, ejecute el archivo como propietario antes de desplegar y permita que la cuenta del sitio lea y escriba en `post_drafts`. El sitio anterior puede seguir leyendo las entradas. Realice los cambios en el editor nuevo cuando termine la actualización. Si regresa a una versión anterior, conserve ambas tablas. El editor usa la base de Podoi y la configuración de acceso existente. Funciona sin conexión a Rendimiento.

## Verificación local {#local-verification}

Use una base desechable con permiso para crear esquemas. Configure `TEST_DATABASE_URL` para esa base y ejecute los [comandos de prueba](editor.md#local-verification). La prueba usa el puerto local 35204 y un esquema temporal que elimina al terminar. Comprueba una publicación existente, la edición de tutoriales, el acceso anónimo, la separación de idiomas, la aprobación y el retiro.

## Pruebas en Rendimiento

El paso obligatorio de pruebas ejecuta `sh tests/ci.sh` en la imagen de Playwright indicada en rendimiento.yaml. Usa Linux x64, PostgreSQL temporal por socket local y servicios simulados. Incluye las pruebas de asistencia e informes cuando están presentes en la rama.

En la página pública, el título de la entrada es el único encabezado principal. Si el Markdown comienza con el mismo título se omite esa repetición. Las listas con guiones bajo «Qué cambió» se presentan numeradas. El tiempo de lectura se estima con 220 palabras por minuto.

## Portadas y lectura

En **Portada**, elija **Subir portada** para seleccionar una imagen JPG, PNG o WebP horizontal. La proporción recomendada es 3:2. El navegador reduce la imagen y el servidor la convierte a WebP sin metadatos. Si falla, elija una imagen más pequeña. Para volver a la opción automática pulse **Usar ilustración de la sección**. La bitácora muestra la computadora y los tutoriales el cuaderno. No se llama a Ollama ni a un proveedor de imágenes.

Guarde el borrador y revise la portada antes de aprobar. La imagen nueva permanece privada hasta publicar esa revisión. Al iniciar una traducción se sugiere la portada del original y después se edita por separado. Las portadas son decorativas. Describa en el texto cualquier información indispensable.

Use dos o más subtítulos de nivel dos (`##`) para generar el índice. En celular, toque **En este artículo**. Para destacar un consejo escriba `> **Consejo:** Revise el borrador.` en una línea aparte. También se admite **Nota**. Los enlaces anterior y siguiente solo incluyen artículos publicados de la misma sección e idioma.

La primera visita autorizada aplica `db/migrations/0003_covers.sql` después de la migración del editor. Si la cuenta no tiene permisos para modificar tablas, aplíquela con la cuenta propietaria. Incluya la base de datos en sus respaldos para conservar las imágenes.

## Formato y vista previa

En **Redacción**, seleccione una frase para aplicar **Negrita** o **Cursiva**. **Subtítulo**, **Lista**, **Pasos**, **Consejo** y **Código** actúan sobre las líneas seleccionadas o la línea del cursor. Si la línea está vacía, escriba sobre el texto de ejemplo. **Deshacer formato** revierte la última aplicación de formato mientras no cambie el texto.

**Enlace** e **Imagen** piden una dirección HTTPS y una descripción. Para imágenes dentro del artículo, utilice una dirección pública de confianza. La vista previa solicita la imagen a ese sitio. Para cargar una portada desde su dispositivo, use **Subir portada**.

Puede usar Ctrl o ⌘ con B, I o K para negrita, cursiva o enlace. **Ampliar vista previa** muestra la lectura a todo el ancho. Los cambios se ven en Markdown y se guardan únicamente al pulsar **Guardar borrador y revisar**.

## Recuperación en el navegador

El editor guarda automáticamente una copia cifrada en este navegador al modificar la entrada. Espere a ver **Copia guardada en este navegador** antes de cerrar. Incluye el texto, los campos de publicación y la portada ya procesada. El material privado del asistente y las propuestas sin aplicar quedan fuera. Puede seguir escribiendo sin conexión si la página ya está abierta.

Vuelva a conectarse e inicie sesión en el mismo perfil del navegador. Abra **Nueva entrada**, la misma traducción en preparación o **Editar** en la publicación correspondiente. Abra **Copia local** por fecha y título y compare el contenido. **Recuperar copia** la lleva al editor. **Deshacer recuperación** devuelve el texto anterior. Si hay varias pestañas, revise cada copia. Una revisión más reciente en Podoi se indica antes de recuperar. Elija **Eliminar copia local** dos veces para descartar una copia que ya no necesita.

**Guardar borrador y revisar** guarda en Podoi y retira la copia local correspondiente tras confirmar el guardado. La publicación requiere aprobación. Las copias locales no se sincronizan entre dispositivos. Borrar los datos del sitio, terminar una sesión de navegación privada o cambiar la clave de sesión o la identidad de Google configurada puede impedir la recuperación. Si el navegador no tiene espacio o bloquea el almacenamiento, conserve el texto y guarde en Podoi.
