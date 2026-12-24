# Importar un borrador de Markdown

1. En el editor privado, abra una entrada nueva o un borrador existente. Para una entrada nueva, elija **Idioma** y **Sección**. Las entradas existentes conservan el idioma, la sección y la dirección permanente.
2. Abra **Importar Markdown** y seleccione un archivo UTF-8 con extensión `.md`, `.markdown` o `.txt` de hasta 200 KiB. Si el texto empieza con un encabezado de primer nivel, se usa como título. En otro caso se utiliza el nombre del archivo.
3. Revise la vista previa. El editor omite el HTML directo y las imágenes, conserva su texto alternativo y admite enlaces HTTP, HTTPS, de correo, a fragmentos y desde la raíz del sitio. Los ejemplos de código entre acentos graves o en bloques delimitados se conservan como texto. Revise la redacción, los enlaces, los datos privados y las fuentes.
4. Pulse **Usar este texto**. Si ya escribió un título o contenido, confirme el reemplazo o cancele para conservar sus cambios. Se respetan el resumen, la dirección personalizada y las etiquetas.
5. Verifique el idioma y la sección. Cuando lo desee, pulse **Guardar borrador y revisar**. Publicar requiere una aprobación aparte.

Una vez abierto el editor, la vista previa y la importación funcionan en el navegador sin conexión. Guardar requiere acceso al servidor de Podoi. El importador no se comunica con la fuente del informe. Si falla la lectura, exporte en UTF-8. Si el archivo es demasiado grande, divídalo antes de importar.

## Verificación {#verification}

Siga las [instrucciones de prueba del editor](editor.es.md#local-verification). La prueba importa sin conexión el ejemplo de `tests/fixtures/rendimiento.md`, comprueba que el borrador siga privado y verifica que el archivo no cargue imágenes externas, ejecute código ni reemplace cambios sin confirmación.
