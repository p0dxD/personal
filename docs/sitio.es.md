# El sitio público de Podoi

Use ES o EN en Inicio, Proyectos, Bitácora, Tutoriales o Sobre mí. La dirección en español conserva «?lang=es». Los enlaces anteriores a /blog y /blog/<slug> siguen funcionando.

Solo se muestran textos publicados. Para una nota de la bitácora, use cuatro encabezados de segundo nivel en Markdown.

    ## Qué construí
    ## Qué cambió
    ## Datos
    ## Mejoras

Incluya periodo y fuente en Datos. Los tutoriales pueden usar pasos libres. Con el editor bilingüe se usa la sección y el grupo de traducción de cada publicación. Los textos anteriores se consideran notas en inglés salvo la etiqueta «tutorial». Sin traducción publicada se conserva el original y se indica su idioma.

Si faltan las publicaciones, revise el acceso a PostgreSQL y su estado de publicación. Sin estadísticas, el laboratorio se oculta. Las demás secciones no necesitan Rendimiento para funcionar.

## Compartir publicaciones

Configure `PODOI_ORIGIN` con el origen HTTPS público sin diagonal final. Cada artículo publicado usa su título, resumen y portada aprobados para Open Graph y la tarjeta de imagen grande de X. Si falta el resumen se toma el inicio del texto. La imagen JPEG de 1200 × 630 usa la ilustración de la sección cuando no hay portada personalizada. Las redes pueden conservar una vista previa anterior en su propia caché.

El sitio indica la dirección canónica y los idiomas publicados. En `/sitemap.xml` se enumeran las páginas públicas y entradas visibles. Sin origen configurado se omiten las direcciones absolutas y el mapa queda vacío. Para comprobarlo abra el mapa y la dirección de una entrada seguida de `/portada`, sin parámetros de idioma. Una publicación retirada deja de ofrecer la imagen.
