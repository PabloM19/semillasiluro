# Semillas Iluro · Rediseño

Abre [dist/index.html](dist/index.html) en un navegador de escritorio o móvil. La portada, las fichas del catálogo y la consulta funcionan desde la carpeta local. Los PDF se abren en sus URLs originales. El acceso profesional de demostración también funciona abriendo el HTML directamente.

## Editar y regenerar

- `contenido.json` guarda el contenido y las imágenes de portada, catálogos y familias, y la selección de los escaparates.
- `generar.py` produce las 23 páginas a partir de ese contenido. Se ejecuta con `python3 generar.py` desde esta carpeta. No requiere instalar paquetes.
- `dist/assets/iluro.css` contiene la retícula, el color, la tipografía, los estados y las reglas de movimiento reducido.
- `dist/assets/sitio.js`, `catalogo.js` y `consulta.js` permiten navegar por las gamas, buscar referencias y preparar consultas, respectivamente.
- `dist/assets/contacto.css` aplica el diseño del formulario guiado y el plano de Dosrius.
- `dist/assets/catalogo.css` reúne la barra de familias, los filtros, las tarjetas, la paginación y el visor de producto del catálogo.
- `dist/assets/busqueda.js` aplica la búsqueda de cabecera. `busqueda-contenido.js` se genera con las categorías, los PDF y las rutas de información. El buscador carga las fichas del catálogo al abrirse. Ofrece accesos directos a Categorías, Productos, Catálogos e Información. Al escribir, los resultados se agrupan por área y se pueden filtrar con los botones que muestran el recuento. Se abre desde la lupa o con Ctrl+K / ⌘K y permite recorrer resultados con las flechas, abrirlos con Enter y cerrarse con Escape.
- `dist/assets/catalogo-datos.js` contiene las 2.412 fichas públicas recopiladas. `FUENTES-IMAGENES.json` vincula los archivos de imagen locales con su origen.

## Probar el portal profesional

Abre [Acceso profesional](dist/acceso.html) o entra desde la cabecera. Escribe un correo válido cualquiera y una contraseña inventada. La pantalla abre directamente la oferta y permite completar un pedido de prueba. Puedes probarla sin servidor.

El portal de compras tiene una cabecera propia con Catálogo, Cesta, Mis pedidos, cierre de sesión y enlace a la web pública. La oferta de prueba agrupa 39 referencias en 36 productos del catálogo público. Permite buscar por nombre o código, filtrar por familia, formato y disponibilidad, y cambiar entre Tarjetas, Tabla y Lista. Se puede seleccionar el formato y añadir cualquier cantidad disponible desde las tres vistas. El contador de la cesta indica el número total de formatos. Desde Mis pedidos se puede repetir un pedido o cargar un CSV con códigos y cantidades.

La demo conserva el historial al recargar la misma pestaña y lo descarta al cerrar sesión. Las credenciales introducidas para la demo se descartan y los pedidos de prueba no realizan cobros, envíos ni comunicaciones externas.

### Comprobar el acceso con cuentas autorizadas

Desde esta carpeta, ejecuta `python3 servir.py` y abre la [prueba de cuentas autorizadas](http://127.0.0.1:8768/acceso.html?cuenta=1). Este recorrido sí valida las credenciales, protege la oferta y separa el historial de cada cuenta. La cuenta de prueba del servidor es `compras@ejemplo.test` con contraseña `iluro-demo`. La [tienda actual](https://semillasiluro.com/acceso-profesionales/) sigue disponible para operaciones reales.

- `servir.py` escucha en `127.0.0.1` y usa el puerto 8768. Puedes indicar otro con `--port`.
- `oferta-demo.json` guarda la selección, los formatos y los precios de prueba en céntimos. La base de datos empieza con esas existencias y las modifica al registrar pedidos.
- La base de datos local se crea en `var/portal.sqlite3`. Puedes usar otra ubicación con `--datos RUTA`. `python3 servir.py --crear-cuenta correo@ejemplo.test` añade una cuenta autorizada a la base elegida.
- `dist/assets/portal.css` y `dist/assets/portal.js` contienen la interfaz compartida. `portal-demo.js` ejecuta la demo en el navegador con los datos generados en `portal-datos.js`. La puesta en producción requiere conectar las cuentas, tarifas, stock y operativa real de la tienda.

## Diseño y alcance

La portada plantea dos recorridos. Un comercio que ya conoce una referencia entra en el buscador. Un comprador que prepara el surtido explora una gama, abre su página y lleva el contexto a la consulta. La foto de plantíos ocupa todo el ancho de la portada, con el titular y las acciones centrados. Los catálogos de campaña se presentan en un carrusel sobre fondo gris. Las tarjetas comparten diseño con la página Catálogos PDF y enlazan directamente con las publicaciones originales. Se puede recorrer con las flechas laterales, el teclado o un gesto horizontal. La página Catálogos PDF organiza las publicaciones en una cuadrícula con las dos primeras portadas a mayor tamaño en escritorio. Se usan el logo, los iconos y las fotografías recopiladas de Semillas Iluro, con Montserrat y colores extraídos de su lámina de marca.

La home incluye cuatro últimos productos y cuatro destacados seleccionados de la portada publicada de Semillas Iluro. Los destacados se presentan con una ficha principal y tres referencias en formato compacto. La lista se edita en `contenido.json` mediante los identificadores de producto y se regenera con el resto de páginas.

En el catálogo, la barra lateral filtra la lista en escritorio y se puede plegar en móvil. Los desplegables admiten teclado y las fichas muestran la descripción, las fotos disponibles y la consulta prerrellenada. La paginación muestra 24 referencias por página.

Los seis capítulos de portada comparten un visor cuya foto cambia en escritorio cuando el capítulo alcanza la zona de lectura. El índice ofrece saltos directos. El recorrido se presenta como una galería de fotos y textos en móvil y con movimiento reducido. Las 14 páginas de familia comparten plantilla y recogen la descripción, las subcategorías publicadas, ejemplos de producto y la consulta contextual.

Contacto reúne el formulario guiado en cuatro pasos, el mapa local de Dosrius con dos escalas y las indicaciones para llegar. El formulario y la ubicación se alinean en altura en escritorio. El flujo empieza por el motivo, continúa con los detalles y los datos de contacto y termina con la revisión. Los enlaces desde el catálogo abren directamente el paso de detalles con la gama o la referencia ya indicadas. El mensaje se puede abrir en el cliente de correo, copiar o guardar como borrador `.eml`. La tienda profesional actual sigue disponible para operaciones reales. Esta entrega es una maqueta local con `noindex`. La cifra exacta de nave queda por confirmar porque Contacto y Privacidad indican numeraciones diferentes.

La cabecera, Volver arriba y la asistencia se comparten entre las páginas. La cabecera blanca de una sola fila queda fija por encima del hero. La flecha aparece al superar el hero o tras avanzar por una página interior. El icono de asistencia gira con el desplazamiento y respeta la preferencia de movimiento reducido. El pie enlaza a [Green Digital](https://zerion.es/green-digital/). El índice de gamas queda separado de la navegación y marca la familia visible con un fondo verde claro que se desliza entre nombres. La asistencia ofrece rutas guiadas para producto, catálogo, acceso profesional y contacto mediante `dist/assets/asistencia.js`.

## Fuentes

- Marca y fotografía de producto. [Semillas Iluro y sus catálogos](https://semillasiluro.com/catalogos-flores-y-semillas/)
- Actividad y punto de atención. [Sobre nosotros](https://semillasiluro.com/sobre-nosotros/) · [Contacto](https://semillasiluro.com/contactanos/) · [Google Maps](https://www.google.com/maps?cid=8129548501629249043)
- Cartografía de Dosrius. [Mapa base simplificado del ICGC](https://www.icgc.cat/es/Geoinformacion-y-mapas/Servicio-de-Mapa-Base), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es). Punto de referencia del [censo de establecimientos de la Diputació de Barcelona](https://do.diba.cat/data/ds/establiments/graella?municipis=08075).
- Montserrat. [Google Fonts](https://fonts.google.com/specimen/Montserrat) · [Licencia OFL incluida](dist/assets/tipo/OFL.txt)

## Comprobaciones

Chrome en macOS, con anchos de 320 a 1920 px y emulación táctil. Se revisó el recorrido al bajar, al subir y con saltos directos. También se probó el catálogo desde `file://`, la búsqueda por referencia, filtros por familia y subcategoría, resultados vacíos, paginación, acceso desde fichas a la consulta, validación de correo y descarga del borrador. El recorrido conserva sus enlaces y fotos con JavaScript desactivado o con movimiento reducido.

En Contacto se verificaron los cuatro pasos, la validación, el retroceso con datos conservados, la preselección desde el catálogo, el borrador y las dos escalas del mapa con el HTML abierto en local. Se comprobó entre 320 y 1440 px, con teclado, movimiento reducido y JavaScript desactivado.

En el portal se verificaron los accesos protegidos, la sesión, la separación de cuentas, los filtros, la cesta, la actualización de existencias, el doble envío del mismo pedido y el historial. Se revisó la interfaz entre 320 y 1440 px.

Se probó el formulario simplificado desde el HTML local y desde HTTP, con datos inventados, registro de un pedido, recarga y cierre de sesión. También se verificó el acceso con cuenta autorizada.

Se revisó el flujo de compra de [Más de Valero](https://masdevalero.vercel.app/portal/) y su implementación local como referencia para las tres vistas, la compra directa por formato, la cesta y el historial. En Iluro se comprobó el recorrido con HTML local y servidor, incluido el acceso con cuenta autorizada.
