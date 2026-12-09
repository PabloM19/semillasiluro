# Semillas Iluro

Rediseño de la web pública y del portal profesional de compras.

- Abre [la web](dist/index.html) o [el acceso profesional](dist/acceso.html) desde la carpeta local. La demostración acepta un correo válido y una contraseña de prueba.
- Para probar el acceso con cuentas autorizadas en local, ejecuta `python3 servir.py`.
- Consulta la [guía del proyecto](LEEME.md) para regenerar las páginas, probar el portal y revisar las fuentes de los recursos.

## Vercel

Importa este repositorio con la raíz del proyecto en `.`. El archivo `vercel.json` publica el HTML, CSS y JavaScript precompilados de `dist/`. La portada abre en `/` y el portal de demostración en `/acceso.html`. La prueba con cuentas autorizadas usa el servidor Python local.
