# Asistencia opcional de escritura

En el editor privado, elija el idioma del borrador. Abra **Asistencia opcional de escritura** y copie el contenido actual o pegue un informe, una conversación o un fragmento de texto. Al crear una traducción vinculada también puede elegir **Copiar original**. Elija **Redactar** o **Traducir**.

Revise el material y quite datos privados. Al seleccionar la casilla y solicitar la propuesta autoriza un solo envío del material indicado al servidor de Ollama configurado, junto con la tarea y el idioma. Cada cambio de material requiere otra autorización. En los modos de solo texto, el título, el resumen y las etiquetas se editan a mano.

Compare los dos textos. Las líneas tachadas desaparecen y las subrayadas son nuevas. El editor agrega al final los enlaces web omitidos y señala cambios en las cifras. Son avisos orientativos. Revise las fuentes sin enlace, el contexto de las cifras, las imágenes y los datos por confirmar. Descarte la propuesta o elija **Usar en el editor**. Mientras no cambie ese texto, puede deshacer la última propuesta. Guardar el borrador y aprobar su publicación siguen siendo pasos separados.

## Del informe a dos borradores

1. En el informe, consulte los cambios recientes y añada solo los títulos que ya revisó. Complete el motivo, el problema y los resultados que pueda respaldar.
2. Abra la asistencia y pulse **Preparar artículo completo**. Revise el material, autorice el envío y pulse **Solicitar propuesta**. Ollama propone título, resumen, etiquetas y contenido según el estilo elegido.
3. Compare los cuatro campos y revise los datos por confirmar. **Usar en el editor** permite corregirlos antes de guardar. Si cambia algún campo mientras espera, pida otra propuesta con el material actualizado.
4. Guarde el borrador. En la revisión elija **Crear versión en inglés** y pulse **Preparar traducción completa** dentro de la asistencia. Revise y autorice este segundo envío. Si ya existe una traducción, el enlace abre esa versión para editarla.
5. Revise y publique cada idioma por separado. Ollama responde en texto con etiquetas. Si falta el título, el resumen o las etiquetas, revise el aviso y complete esos campos. Sus valores anteriores se conservan. Si no se distingue el cuerpo, revise «Texto recuperado», quite lo que no quiera usar y pulse «Comparar sin volver a enviar». La comparación ocurre en el navegador y solo se aplica al pulsar «Usar en el editor». Las respuestas truncadas se rechazan. Un error 500 indica una falla del servidor de Ollama. No hay reenvío automático.

## Configuración del servidor

La asistencia está apagada por omisión. Para activarla configure ambas variables privadas y reinicie el servicio:

- `PODOI_OLLAMA_ORIGIN` es el origen de un servidor de confianza, por ejemplo `https://ollama.example.com`, sin ruta, credenciales ni barra final. Use HTTPS en redes compartidas.
- `PODOI_OLLAMA_MODEL` es el nombre de un modelo ya instalado en ese servidor.

Podoi desactiva el razonamiento extendido y mantiene activa la conexión mientras espera. Llama a `/api/chat` sin seguir redirecciones. No usa Rendimiento. Aplique las reglas de privacidad y retención del servidor elegido. Si el servicio tarda más de tres minutos, falla o está desactivado, el texto se conserva en el editor. Puede seguir escribiendo y guardar a mano. Quite las variables para desactivar las solicitudes.

## Pruebas

Con la base de pruebas aislada, Playwright, Chromium y la compilación indicados en [el editor](editor.es.md), ejecute `node --test tests/assistant.mjs`. Las pruebas usan un servidor simulado, el puerto local 35201 y un esquema temporal en `TEST_DATABASE_URL`. No necesitan un modelo real.

Para guardar una traducción, pulse **Usar en el editor**, escriba el título en el idioma de destino y pulse **Guardar borrador y revisar**. No se requieren cifras. Los avisos sobre cantidades añadidas u omitidas son orientativos.

## Elegir el estilo antes de redactar

En **Preparar artículo completo**, elija artículo personal, artículo técnico, tutorial o resumen mensual por temas. Al preparar un informe mensual, el editor reconoce el mes del informe y propone el resumen por temas. Añada al material solo lo que sepa sobre el problema, el cambio y cómo lo comprobó. Deje sin responder lo que desconozca.

**Incluir versiones y estadísticas** indica al modelo si debe mencionar esas cifras en la propuesta. Al desmarcarla se excluyen del envío las etiquetas de versión y los conteos reconocibles de la plantilla. El texto libre puede incluir cifras. Quite datos privados antes de autorizar. Cambiar una opción requiere volver a autorizar. Revise las cifras aunque haya pedido omitirlas y confirme que el texto refleje su experiencia.

Las preguntas que el modelo marca para revisión aparecen en **Preguntas para usted** y quedan fuera del artículo. Escriba debajo de cada pregunta. Revise **Revisar envío completo**, autorice la solicitud y pulse **Regenerar con mis respuestas**. Solo se envían las respuestas que escribió. Se conservan en esta pantalla si falla el envío y se borran al cambiar de tarea o salir. La vista de lectura muestra la propuesta antes de aplicarla. Revise también el texto por si quedaron preguntas sin marcar. La traducción conserva el texto original sin aplicar el estilo de redacción.

En un artículo completo, la revisión de cifras considera el título, el resumen, las etiquetas y el cuerpo juntos. Las cifras omitidas se muestran como nota informativa. Puede continuar si las dejó fuera a propósito. Compruebe las cifras nuevas contra sus fuentes.
