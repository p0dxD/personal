# Asistencia opcional de escritura

En el editor privado, elija el idioma del borrador. Abra **Asistencia opcional de escritura** y copie el contenido actual o pegue un informe, una conversación o un fragmento de texto. Al crear una traducción vinculada también puede elegir **Copiar original**. Elija **Redactar** o **Traducir**.

Revise el material y quite datos privados. Al seleccionar la casilla y solicitar la propuesta autoriza un solo envío del material indicado al servidor de Ollama configurado, junto con la tarea y el idioma. Cada cambio de material requiere otra autorización. El título, el resumen y las etiquetas se editan a mano.

Compare los dos textos. Las líneas tachadas desaparecen y las subrayadas son nuevas. El editor agrega al final los enlaces web omitidos y señala cambios en las cifras. Son avisos orientativos. Revise las fuentes sin enlace, el contexto de las cifras, las imágenes y los datos por confirmar. Descarte la propuesta o elija **Usar en el editor**. Mientras no cambie ese texto, puede deshacer la última propuesta. Guardar el borrador y aprobar su publicación siguen siendo pasos separados.

## Configuración del servidor

La asistencia está apagada por omisión. Para activarla configure ambas variables privadas y reinicie el servicio:

- `PODOI_OLLAMA_ORIGIN` es el origen de un servidor de confianza, por ejemplo `https://ollama.example.com`, sin ruta, credenciales ni barra final. Use HTTPS en redes compartidas.
- `PODOI_OLLAMA_MODEL` es el nombre de un modelo ya instalado en ese servidor.

Podoi desactiva el razonamiento extendido y mantiene activa la conexión mientras espera. Llama a `/api/chat` sin seguir redirecciones. No usa Rendimiento. Aplique las reglas de privacidad y retención del servidor elegido. Si el servicio tarda más de tres minutos, falla o está desactivado, el texto se conserva en el editor. Puede seguir escribiendo y guardar a mano. Quite las variables para desactivar las solicitudes.

## Pruebas

Con la base de pruebas aislada, Playwright, Chromium y la compilación indicados en [el editor](editor.es.md), ejecute `node --test tests/assistant.mjs`. Las pruebas usan un servidor simulado, el puerto local 35201 y un esquema temporal en `TEST_DATABASE_URL`. No necesitan un modelo real.

Para guardar una traducción, pulse **Usar en el editor**, escriba el título en el idioma de destino y pulse **Guardar borrador y revisar**. No se requieren cifras. Los avisos sobre cantidades añadidas u omitidas son orientativos.
