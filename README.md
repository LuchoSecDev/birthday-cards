# Tarjetas de cumpleaños

Tarjetas interactivas que se abren como un libro: pastel con velas que se apagan,
confeti, vibración en el celular y "Cumpleaños feliz" al abrir. Cada persona tiene
su propia carpeta generada, lista para subir a Cloudflare Pages, con vista previa
al compartir el enlace (WhatsApp, Telegram...).

## Estructura

```
plantilla/          código y diseño, igual para todas las personas
  index.html        estructura de la tarjeta (los {{...}} los rellena el script)
  tokens.css        colores y tipografías (cambiar el diseño empieza aquí)
  estilos.css       diseño de la tarjeta
  pastel.css        colores y animaciones del pastel (reflejo, luz de las velas)
  pastel.js         dibujo del pastel (lo comparten la tarjeta y la vista previa)
  tarjeta.js        abrir/cerrar, velas, confeti, vibración, canción
  fuegos.js         final "fuegos": cielo estrellado y fuegos artificiales
  nieve.js          copos de nieve de la portada "regalo" navideña
  flores.js         girasoles y lirios (portada "sobre", decoración y final "flores")
  og.html           plantilla de la imagen de vista previa (og.png, 1200x630)
  favicon.svg       icono de la pestaña (pastel); el script le pone los colores del
                    tema y genera apple-touch-icon.png (180x180) para Safari/iPhone
personas/           un JSON por persona: textos, número de velas y URL
                    (solo ejemplo.json va a git; los tuyos quedan en tu equipo)
preparar-sitio.ps1  construye sitio/<persona>/
sitio/              salida generada (no se guarda en git)
```

## Hacer una tarjeta nueva

1. Copia `personas/ejemplo.json` como `personas/<persona>.json` (solo minúsculas,
   números y guiones; por ejemplo `ana.json`) y edita los textos.
   `url` es la dirección donde la publicarás, sin `/` final.
   El `.gitignore` deja fuera de git todo `personas/` salvo `ejemplo.json`, para que
   nombres y mensajes personales no terminen en un repositorio público.
2. Constrúyela (necesita Chrome o Edge instalado para generar la imagen):

   ```
   powershell -ExecutionPolicy Bypass -File .\preparar-sitio.ps1 ana
   ```

3. Revisa `sitio/ana/og.png` y sube la carpeta `sitio/ana` a Cloudflare Pages
   (Workers & Pages → Create → Pages → Upload assets). Para actualizar una ya
   publicada: Create deployment y sube la carpeta de nuevo.

El script valida el JSON y explica qué campo está mal antes de generar nada.

### Campos del JSON

| Campo | Qué es |
|---|---|
| `nombre` | Aparece en la portada ("para Ana") y en la vista previa |
| `saludo` | Título del mensaje interior |
| `mensaje` | Lista de párrafos (admite emojis) |
| `firma` | Firma al final |
| `tema` | Opcional: `coral` (por defecto), `azul`, `morado` o `rosado`. Los temas viven en `plantilla/tokens.css` |
| `portada` | Opcional: cómo se abre. `libro` (por defecto, la portada gira) o `regalo` (escena nocturna con el regalo en la base del árbol y nieve cayendo; al tocar, el regalo se acerca, se abre y sale la carta) o `sobre` (una carta con sello de lacre con la inicial del nombre y un gato asomado; al tocar el sello se parte, la solapa se abre y la carta sale) |
| `cancion` | Opcional: música al abrir. `cumpleanos` (por defecto, "Cumpleaños feliz") o `navidad` ("Jingle Bells" con campanitas y cascabeles) o `cajamusical` ("Cumpleaños feliz" con sonido de caja musical y eco) |
| `decoracion` | Opcional: `ninguna` (por defecto), `navidad` (acebo en el pastel y un arbolito cuyas luces y estrella se encienden al soplar) o `flores` (girasoles y lirios de azúcar en el pastel y la silueta de un gato junto a él, que salta al soplar) |
| `velas` | De 1 a 9 velas normales |
| `numero` | Opcional: velas con forma de número (ej. `18`, hasta 99). Si está, reemplaza a `velas` |
| `final` | Opcional: qué pasa al apagar la última vela. `confeti` (por defecto) o `fuegos` (el fondo se oscurece, aparece un cielo estrellado y salen fuegos artificiales) o `flores` (se abren ramilletes de girasoles y lirios en las esquinas de la carta y caen pétalos; la foto aparece "prensada" entre flores) |
| `foto` | Opcional: ruta de una foto dentro de `personas/` (ej. `ana/foto.jpg`). Aparece como polaroid al apagar las velas. El script la reduce a 1000 px y le quita los datos ocultos de la cámara (EXIF, incluida la ubicación GPS) |
| `pieFoto` | Opcional: texto escrito a mano bajo la foto |
| `url` | Dirección donde se publicará, sin `/` final (la necesita la vista previa) |
| `previa.titulo` / `previa.descripcion` | Textos que se ven al compartir el enlace |

## Probar en local

Abrir `sitio/<persona>/index.html` con doble clic funciona en la mayoría de navegadores,
pero lo más fiel a Cloudflare es servir la carpeta:

```
python -m http.server 8765 --directory sitio/ana
```

y abrir http://localhost:8765. Si cambiaste algo y no se ve, recarga sin caché
(Ctrl+Shift+R): el navegador puede seguir usando los CSS/JS anteriores.

## Cosas a saber

- `preparar-sitio.ps1` debe guardarse en **UTF-8 con BOM**: Windows PowerShell 5.1 lee
  los `.ps1` sin BOM como ANSI y rompería las tildes y la ñ de la vista previa.
- La vista previa la leen apps que **no ejecutan JavaScript**; por eso sus textos van
  escritos en el HTML por el script y la imagen es un PNG, no la tarjeta en vivo.
- WhatsApp guarda la vista previa de enlaces ya compartidos: un cambio solo se ve en
  enlaces compartidos después.
- Si el subdominio lleva ñ o tildes, `url` va en Punycode (`xn--...`), que es como
  las apps piden la imagen.
- En iPhone no vibra (Safari no tiene la API de vibración) y la música no suena con
  el interruptor de silencio activado.
