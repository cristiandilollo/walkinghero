# WalkHero 3D — versión 1.2

## Nuevo en 1.0
- Resplandor, más detalle en personajes, jefe más chico, decorado por mundo, portal y pantalla entre niveles.

## Nuevo en 0.9
- Niveles de 300 m, jefe en la meta, mejores gráficos y efectos, más obstáculos y menos pociones.

## Nuevo en 0.8
- Sin modo GPS. Jefe al final de cada nivel, hechizo con sonido mágico, héroe más bajo y con anteojos rojos.

## Nuevo en 0.7
- Enemigos por nivel, hechizos (botón o tecla F), 5 vidas, una poción por nivel, camino ancho y héroe enano.

## Nuevo en 0.6
- Niveles de 500 m con 4 mundos, héroe hechicero, obstáculos encantados, retroceso y audio corregido en iPhone.

## Nuevo en 0.5
- Estilo anime (colores planos y contornos), héroe scout de pelo largo y trote automático.

## Nuevo en 0.4
- Salto (botón o espacio), troncos para saltar y monedas en altura.
- Sonidos de salto, pasos, golpe y monedas, música suave y botón para silenciar.
- Cielo, nubes, montañas, flores, texturas, mejores sombras y partículas.
- Controles de teclado (flechas o WASD).

## Novedades
- Personaje 3D con rostro, pelo, mochila y extremidades articuladas.
- Cámara de seguimiento en tercera persona.
- Sendero, árboles, rocas y entorno con niebla/iluminación.
- Monedas coleccionables que suman 15 XP.
- Progreso local: XP, monedas y distancia.

## Publicar en GitHub Pages
Reemplazá los archivos de la carpeta `walkinghero` del repositorio por estos archivos (manteniendo la carpeta raíz del sitio), hacé commit y push. Esperá a que GitHub Pages termine el deploy y recargá la web en Safari.

Si la app ya estaba agregada a la pantalla de inicio, cerrala completamente y volvé a abrirla. Si sigue mostrando la versión anterior, recargá la página en Safari; el service worker puede tardar en actualizar.

## Notas
- Three.js se descarga desde jsDelivr; la primera carga requiere Internet.


## Actualización 1.2
- Mejora visual toon: texturas procedurales de suelo y sendero con relieve, vegetación por capas, detalle de corteza, nubes y materiales con tone mapping.
- Cada jefe final deja una poción de poder coleccionable.
- Cada poción aumenta el daño mágico un 50% multiplicativo (x1.50, x2.25, x3.375, etc.) y cambia el color de los hechizos.
- La mejora de hechizos queda guardada localmente y se muestra en el HUD. La poción de vida existente no cambia.
- Se conserva el diseño, los controles, los mundos, los enemigos y las reglas de progresión existentes.

## Actualización 1.3
- La progresión de poder de nuevas pociones baja a +25% multiplicativo por jefe. El poder que ya estaba guardado en versiones anteriores se conserva; solo las siguientes mejoras avanzan más lentamente.
- Las vidas se muestran como varitas mágicas.
- Ritual de aparición del jefe con portal, runas, pulsos de luz y audio; secuencia de derrota con encogimiento, partículas y transición al siguiente nivel.
- 4D: la PWA sigue siendo un juego 3D; se pueden simular efectos de dimensión/tiempo, pero no una cuarta dimensión espacial real ni efectos físicos externos.
