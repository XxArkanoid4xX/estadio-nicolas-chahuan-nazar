# Estadio Nicolás Chahuán Nazar · Seat View

Explorador 3D del Estadio Municipal Nicolás Chahuán Nazar de La Calera, sede de Unión La Calera. Permite elegir una butaca del modelo, mirar el campo desde esa posición y alternar entre dos perspectivas.

## Explorar y comparar

1. Prueba las vistas general, aérea, exterior y a nivel de cancha. Arrastra para rotar, usa la rueda o pellizca para acercar y alterna entre iluminación diurna y nocturna.
2. Abre el plano. Elige entre Pacífico Bajo, Pacífico Alto, Andes Bajo, Andes Alto y Galería Sur. Selecciona un sector, una fila y un número o busca un código como `AB-B03-F05-A07`.
3. Elige **Ver desde esta ubicación**. La cámara se sitúa a la altura aproximada de una persona sentada. Los controles de giro y zoom conservan esa posición.
4. Abre otra ubicación para comparar las dos últimas vistas. El comparador alterna sus cámaras en el mismo visor y permite contrastar altura, distancia al campo y rumbo inicial.

## Referencias del estadio

| Elemento | Base de referencia | Aplicación |
| --- | --- | --- |
| Arquitectura | El recinto renovado se inauguró en 2019. El MOP identifica tres graderías en los costados oriente, poniente y sur. | Dos niveles laterales, galería sur descubierta y cabecera norte abierta. |
| Cubiertas y fachadas | Las fotos y plantas de INDUSTRIALDRAFT muestran dos cubiertas blancas de perfil curvo, pórticos de acero y cerramientos perforados. | Dos tensomembranas independientes, nervaduras curvas y fachadas con paneles y diagonales. Las luminarias se ubican bajo las cubiertas. |
| Sectores | Convocatorias de partidos usan Andes Alto, Andes Bajo, Pacífico y Galería Sur. El plano de la obra distingue graderías poniente y oriente y el sector sur. | Cinco zonas de visualización, divididas en sectores referenciales. El recinto VIP no se ofrece como inventario separado. |
| Cancha y orientación | El MOP documenta superficie sintética. La orientación del eje longitudinal se estimó en 8° a partir del perímetro cartográfico. | Campo de 105 × 68 m como escala de reconstrucción, césped procedural, líneas, arcos y redes. |
| Entorno | La planta distingue el cierre y pantalla al norte, la plaza de calle Teresa al sur, el gimnasio y la piscina. | Se reconstruyen como contexto espacial con formas y medidas aproximadas. |

- [Dirección de Arquitectura del MOP · Inauguración y graderías](https://arquitectura.mop.gob.cl/inauguran-renovado-estadio-nicolas-chahuan-nazar-de-la-calera/)
- [INDUSTRIALDRAFT · Fotografías, plantas y detalles del proyecto](https://www.archdaily.cl/cl/913403/estadio-municipal-nicolas-chahuan-nazar-industrialdraft)
- [Planta de emplazamiento de Fernando Guarello](https://www.archdaily.cl/cl/913403/estadio-municipal-nicolas-chahuan-nazar-industrialdraft/5c8fe96c284dd14c8200033e-estadio-municipal-nicolas-chahuan-nazar-industrialdraft-planta-de-emplazamiento)
- [Cruzados · Sectores Andes Alto, Andes Bajo, Pacífico Bajo y Sur](https://cruzados.cl/news/detail/informacion-venta-de-entradas-union-la-calera-vs-universidad-catolica/)
- [OpenStreetMap · Cancha y orientación](https://www.openstreetmap.org/way/657447624)
- [Primicias · Vista aérea del recinto](https://www.primicias.ec/noticias/jugada/estadio-cesped-sintetico-union-calera-liga-libertadores/)

La fotografía de portada de [Carlos Figueroa Rojas](https://commons.wikimedia.org/wiki/File:Estadio_Municipal_Nicol%C3%A1s_Chahu%C3%A1n_Nazar,_Deportes_Limache_v_Lautaro_de_Buin_20230827_21.jpg) está publicada bajo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Se recortó y convirtió a WebP. El resto de las imágenes y planos se consultaron como referencia y no se distribuyen con la aplicación.

## Implementación

React 19, TypeScript, Three.js, Vite y CSS. El visor se carga de forma diferida. Renderiza por demanda y adapta la densidad y las sombras a la pantalla. Las butacas usan instancing y las graderías agrupan geometría. El plano y la búsqueda permanecen utilizables aunque el navegador no pueda iniciar WebGL.

- `src/model/` define tramos, geometría de gradas, cubiertas, fachada, luz y entorno.
- `src/data/locations.ts` comparte las mismas superficies para generar bloques, filas y coordenadas individuales.
- `src/view/` fija la cámara a 1,14 m sobre el escalón de la butaca, con una pequeña separación horizontal hacia el campo. `src/ui/` conecta plano, búsqueda, vista y comparación.

## Desarrollo y verificación

Requiere Node.js 24 y npm.

```powershell
npm ci
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
```

Para la prueba de navegador, instala Chromium con `npx playwright install chromium`, sirve el build con `npm run preview -- --host 127.0.0.1 --port 4298 --strictPort` y ejecuta `npm run test:browser`. Las variables opcionales `LC_URL`, `LC_CHROMIUM` y `LC_EVIDENCE` seleccionan el sitio, el binario y la carpeta de capturas. Vercel publica `dist` con el preset Vite. La aplicación funciona sin variables de entorno.

## Precisión

Las alturas, filas, códigos y obstrucciones se aproximan a partir de referencias públicas. El modelo no representa el inventario autorizado para un partido. Las vistas iluminadas y las distancias son simulaciones de la geometría disponible.

## Luz del partido y alrededores

El simulador calcula la posición solar con SunCalc y la hora civil de Chile. Su eje de cancha utiliza una orientación cartográfica aproximada de -7,3° respecto al norte geográfico. La exposición individual cruza la geometría de la escena a la altura de ojos. Dos proyectores de referencia aportan sombras y el resto completa la cobertura visual. La intensidad es ilustrativa. [Cancha en OpenStreetMap](https://www.openstreetmap.org/way/657447624).

En la plaza sur se diferencian los recorridos a la piscina y al gimnasio. La cubierta ondulada de cada lateral se usa para calcular incidencia por localidad. Las dimensiones de veredas y fachadas son orientativas. [Planos de Industrialdraft](https://www.archdaily.cl/cl/913403/estadio-municipal-nicolas-chahuan-nazar-industrialdraft).
