# Sitio de José Melo

Sitio estático en HTML, CSS y JS, sin instalación ni compilación. Dirección: https://josemelo.cl

| Carpeta | Qué tiene |
| --- | --- |
| `datos/` | Trabajos, textos en inglés, partes del reel, experiencia y contacto |
| `cv/` | El currículum que bajan los botones del sitio (`Curriculum_Jose_Melo.pdf`) y la versión simple, que solo tiene enlace directo |
| `media/` | Clips cortos, imágenes fijas, íconos y vista previa para compartir |
| `sonidos/` | Sonidos de los juegos escondidos; origen y licencias en `LEEME.txt` |
| `fuentes/` | MZ Empalme y MZ Pista (propias) y Chivo (licencia OFL) |

## Dónde están los videos
Los videos completos y el reel no están en este repositorio: viven en Cloudflare R2, en https://videos.josemelo.cl. Cada archivo se llama igual que el identificador de su trabajo, por ejemplo `robotica.mp4`.
Si un video no carga y el trabajo tiene código de YouTube, el sitio muestra esa versión.

## Si cambias el reel
En computador, el cabezal del reel se arrastra y la imagen lo sigue con una copia liviana, `media/reel-proxy.mp4` (270 × 480, 10 cuadros por segundo, sin sonido). Al subir un reel nuevo, exporta también esa copia y reemplázala. Si no la tienes, deja vacío el campo "Copia liviana del reel": el cabezal funciona igual, solo que la imagen responde más lento.
Actualiza además los segundos de cada parte en "Partes del reel".
Súbelo a R2 con un nombre nuevo (`reel-v3.mp4`, por ejemplo) y cambia la dirección en "Video del reel": si reemplazas un archivo con el mismo nombre, Cloudflare puede seguir mostrando el anterior por un rato.

## Editarlo sin código
Entra a https://app.pagescms.org con tu cuenta de GitHub y abre este repositorio. Los formularios salen de `.pages.yml`. Cada cambio que guardes aparece en el sitio en unos minutos.

Para agregar un trabajo:
1. Exporta el video completo en MP4 (H.264, 1080p, 4 a 6 Mbps) y arrástralo al depósito de R2.
2. En el formulario pega su dirección, `https://videos.josemelo.cl/nombre.mp4`.
3. Sube un clip corto sin sonido y una imagen fija para la tarjeta.

## Abrirlo a Google
Mientras `index.html` tenga la línea `<meta name="robots" content="noindex">`, los buscadores no muestran el sitio. Bórrala cuando quieras que te encuentren por tu nombre.

## Verlo en tu computador
Abrir `index.html` con doble clic no carga los trabajos. Usa `python -m http.server` en esta carpeta y entra a http://localhost:8000
