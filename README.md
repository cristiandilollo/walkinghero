# WalkHero 3D — versión 1.18

## Nuevo en 1.9
- Dos personajes para elegir (hechicero y mago) y enemigos con aspecto más adolescente.

## Nuevo en 1.8
- Estética para chicos más grandes: luz nocturna, paisajes angulosos, héroe menos cabezón, enemigos más fieros e interfaz oscura.

## Nuevo en 1.7
- Ogros, dragones y duendes rehechos, diablos (nivel 9), brujas (nivel 10), animación propia por mundo y menú de pausa.

## Nuevo en 1.6
- Siluetas propias en los mundos 5 a 8, hechiceros con disparo avisado, patrones de movimiento, dificultad +20% cada 5 niveles (tope +400%), pantalla de inicio y vista completa en celular.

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


## Actualización 1.4 — ocho mundos temáticos
- Se amplía la aventura de 4 a 8 niveles temáticos: Bosque encantado, Pantano embrujado, Cumbres heladas, Valle del dragón, Reino de los Elfos, Torre de los Hechiceros Oscuros, Aldea de los Duendes y Reino de los Muñecos de Galletita.
- Cada mundo nuevo incorpora enemigos visualmente diferenciados, decoración, paleta ambiental y jefe final propio.
- En el nivel 6, los hechiceros oscuros lanzan proyectiles mágicos que se pueden esquivar. Cada 3 impactos recibidos se pierde 1 vida; el contador vuelve a cero.
- Se conserva la longitud de 300 m por nivel, los controles, el sistema de vidas, la progresión de daño mágico y la escala de resistencia de enemigos/jefes existente.
- Los ocho mundos se recorren en ciclo; la aventura continúa después del nivel 8.


## Actualización 1.5 — capa 3D inmersiva
- Iluminación de acabado cinematográfico con bloom moderado y viñeta sutil, manteniendo el estilo anime/toon.
- Capa de motas luminosas ambientales con profundidad y movimiento, adaptada a la paleta de cada mundo.
- Portales de jefe con nodos de energía orbitales, anillos rúnicos y pulsación de luz reforzada.
- Cámara con parallax suave según el movimiento, ajuste dinámico de campo visual y acercamiento cinematográfico durante la aparición/derrota del jefe.
- Leve dilatación temporal durante la secuencia de derrota del jefe.
- Audio con paneo estéreo según la posición lateral del héroe. Vibración háptica opcional cuando el navegador/dispositivo la admite; Safari iOS puede no ofrecerla.
- Ajustes de calidad para moderar el uso de GPU en móviles.
- No se modifican controles, distancias, vidas, daño, resistencia, enemigos ni progresión.


## Actualización 1.10 — selección de personaje y carga
- La pantalla inicial muestra ambos personajes 3D simultáneamente para compararlos antes de elegir.
- Al seleccionar uno se resalta su tarjeta; al iniciar, queda únicamente el personaje elegido en el centro del escenario.
- Se sincronizaron las versiones de caché del Service Worker y las referencias CSS/JS para evitar servir archivos desactualizados.
- Se agregó un mensaje visible si falla la carga del motor 3D o de un componente externo.


## Actualización 1.11 — carga resiliente del motor 3D
- Three.js intenta cargarse desde jsDelivr, Unpkg y esm.sh en caso de que el primer CDN no responda.
- La pantalla de inicio informa qué proveedor está intentando y muestra un error más claro si no logra conectar.
- Se actualizó la caché del Service Worker para evitar reutilizar los archivos anteriores.
- No se modifican personajes, controles, niveles ni mecánicas.


## Actualización 1.12 — campaña de 21 niveles
- Los dos protagonistas se reducen al 75% de su altura anterior, tanto en la selección como durante la aventura.
- Se rediseñan los enemigos del Bosque Encantado con criaturas pequeñas, legibles y de fantasía amable.
- Se rediseñan los guardianes élficos con siluetas altas, estilizadas y armaduras ornamentales.
- La campaña ahora tiene 20 niveles temáticos y un nivel 21 final. Se agregan diez mundos originales: Jardines del Reloj de Cobre, Biblioteca Sumergida, Islas Flotantes, Carnaval de la Luna, Dunas de Cristal Ámbar, Ciudad de los Engranajes, Reino Coralino, Archipiélago del Vendaval, Laberinto de los Espejos y Ciudadela de la Lluvia Estelar.
- Cada mundo nuevo incorpora enemigos originales, jefe y decoración propios. La fantasía combina aventura de cuento, magia escolar, criaturas fantásticas y humor visual, sin reproducir personajes de obras existentes.
- El nivel 21 es El Umbral del Vacío: tres magos oscuros voladores lanzan hechizos y el Gran Mago del Vacío, de tamaño colosal, arroja proyectiles. La arena es más ancha y permite desplazamiento lateral y longitudinal.
- Al derrotar al jefe final aparece el cierre de campaña con tiempo total, monedas ganadas durante la aventura y monedas acumuladas. Se guarda un historial local de hasta 20 finalizaciones.
- El botón «Jugar otra vez» reinicia el recorrido de campaña y conserva monedas, experiencia y registros.


## Actualización 1.13 — portada y primer mundo renovados
- Nueva pantalla inicial cinematográfica a pantalla completa, con portal animado en 3D, presentación de la aventura y selección clara de los dos protagonistas.
- Se mantienen las vistas previas 3D de ambos personajes; la selección queda resaltada y el botón de entrada se habilita cuando carga el motor.
- El nivel 1 pasa a llamarse **La Academia del Primer Portal**, con paleta nocturna azul, turquesa y dorada, torres arcanas, runas y cristales flotantes.
- Los enemigos del primer nivel ahora son tres criaturas diferenciadas y legibles: una gargolita alada, un grimorio volador y una lechuza familiar.
- El jefe del nivel 1 es el **Guardián del Primer Portal**, de mayor presencia visual.
- No se modifican controles, daño, vidas, dificultad, distancias, progreso ni los otros 20 mundos.


## Actualización 1.14 — criaturas del primer mundo en alta definición
- Se reconstruyen los tres enemigos de La Academia del Primer Portal con geometría más suave y mayor detalle: gargolita de piedra pulida, grimorio encantado y lechuza familiar.
- La gargolita incorpora ojos expresivos con iris y reflejos, placas talladas, alas con nervaduras, garras y núcleo rúnico.
- El grimorio incorpora encuadernación repujada, cantos metálicos, páginas visibles, ojos expresivos y alas de pergamino.
- La lechuza incorpora plumaje por capas, máscara facial, ojos de cristal, pico, cola y detalles en el pecho.
- Se mejora la definición de las geometrías y se suavizan los contornos para una lectura visual más limpia en móvil. No se modifican las mecánicas, tamaños de colisión ni dificultad.
- Se actualiza la caché de la PWA a `walkhero-v24`.


## Actualización 1.15 — revisión final y modelos de personaje refinados
- Se refinaron los dos protagonistas con proporciones más limpias, rostro con iris y reflejos, mechones de cabello, capas, costuras, broches, brazales, guantes y accesorios mágicos. Se mantiene la escala al 75%.
- Se reconstruyó el guardián élfico con rostro más expresivo, cabello largo en capas, armadura de hojas, capa, gemas y arco.
- Se elevaron los diseños de los diez mundos 11 a 20 con siluetas más específicas y accesorios propios por temática.
- Se rehízo el diseño de los magos voladores del nivel final con túnicas en capas, máscara, ojos luminosos, alas de sombra, brazos extendidos, báculo y halo rúnico.
- Se corrigieron argumentos de escala/rotación en generadores 3D que podían causar errores al construir algunos modelos.
- Se corrigió el anillo de cintura de los enemigos de mundos nuevos, se limpiaron efectos temporales al cambiar de nivel y se evitó duplicar el registro de finalización.
- Se corrigió el oscurecimiento acumulativo de materiales entre mundos y el contador de distancia de la sesión.
- Se eliminó un listener duplicado y se mejoró la limpieza de temporizadores de carga de Three.js.
- No se alteran los controles, daño, vidas, distancias, dificultad ni la progresión de la campaña.
- Caché renovada a `walkhero-v25`.


## Actualización 1.16 — pase de calidad visual premium
- Se conserva el diseño estilizado anime/toon y la escala del 75% de los dos protagonistas.
- Se añaden materiales textiles con microtextura, herrajes metálicos PBR, costuras, bordados, hombreras, detalles faciales, mechones posteriores y accesorios diferenciados para el hechicero y el mago.
- Se enriquecen las tres criaturas de La Academia del Primer Portal con detalles de superficie y silueta; sus alas ahora tienen aleteo procedural.
- Se refina el Guardián del Primer Portal con placas de armadura, grebas, emblema pectoral y filigrana.
- No se modifican controles, físicas, hitboxes, colisiones, daño, vidas, resistencia, dificultad, distancias ni progresión.
- Los modelos siguen siendo geometría procedural de Three.js. Esta versión es un paso de acabado visual; para alcanzar un estándar de producción móvil de primera línea, la siguiente fase debe incorporar modelos originales GLB riggeados y animaciones creadas en un pipeline 3D dedicado.
- Caché renovada a `walkhero-v26`.


## Corrección 1.17 — material de armadura del guardián
- Se define el material `armorLight` dentro del constructor del Guardián del Primer Portal, donde se utilizaba para las plumas metálicas de su armadura.
- Se evita el error de referencia `armorLight is not defined` al construir el jefe del nivel 1.
- Se actualizan las referencias de recursos y la caché de la PWA a `walkhero-v27`.


## Actualización 1.18 — piloto visual semirrealista del nivel 1
- El nivel 1 pasa a llamarse **Mercado de la Ciudadela** y adopta una dirección artística de aventura medieval con luz natural, arquitectura de piedra y madera, puestos, toldos, balcones, faroles y ciudadanos de mercado.
- El sendero del primer nivel utiliza textura procedural de adoquines con relieve PBR; los edificios y personajes ambientales usan materiales físicos (MeshStandardMaterial), mapas de textura y superficies con rugosidad/metalidad diferenciadas.
- Los dos protagonistas conservan su escala del 75%, pero pasan a materiales PBR y se eliminan los contornos negros de tinta para acercarse al acabado de la referencia.
- Gargolita, grimorio, lechuza y Guardián del Primer Portal del nivel 1 se convierten a materiales PBR y sin outlines; los otros mundos mantienen su tratamiento visual previo.
- La avenida se ensancha únicamente en el nivel 1 y se amplía el margen lateral de movimiento. No se modifica el daño, las vidas, la resistencia, las distancias ni las reglas de combate.
- Los otros 20 mundos, jefes y sus mecánicas se conservan.
- Se actualiza la caché a `walkhero-v28`.

**Nota de alcance:** esta entrega es un piloto procedural PBR con geometría y texturas generadas dentro del juego. No equivale todavía a usar personajes escaneados/modelados profesionalmente, rigs faciales avanzados ni packs de assets AAA; es el primer paso para validar la nueva dirección visual manteniendo Three.js y la PWA.


## v1.19 — Piloto GLB del protagonista
- Se incorpora `assets/heroes/archmage_pro.glb` como modelo del hechicero principal.
- Se conservan el protagonista alternativo procedural y el fallback si falla la descarga del GLB.
- Se reproducen los clips incluidos en el GLB: Idle, Walk y Run, con transiciones suaves.
- Se mantiene la escala de personaje al 75%, la selección de héroe y las mecánicas existentes.
- El Service Worker precarga el GLB y usa la caché `walkhero-v29`.
- El modelo procede de Archmage de vinish.dev, licencia CC BY 4.0; ver atribución en `assets/heroes/ATTRIBUTION.txt`.


## v1.20 — Corrección de carga del GLB
- Se importa GLTFLoader desde la URL ESM explícita de Three.js r160.
- Se resuelve la ruta del GLB respecto de `document.baseURI`, compatible con GitHub Pages bajo subruta.
- Se muestra progreso de descarga y el error concreto si falla el modelo; el juego conserva el fallback.
- Se mantiene el modelo `assets/heroes/archmage_pro.glb` y las animaciones originales.
- Caché renovada: `walkhero-v30`.
