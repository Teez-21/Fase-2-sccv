# Fuentes de geometría y códigos

La geometría utilizada en esta primera versión fue proporcionada directamente por el usuario en `Municipios_Cundinamarca.geojson`. El pipeline conserva los 11 municipios del estudio y 49 geometrías municipales vecinas para dibujar un contexto regional en gris claro; las normaliza y simplifica durante la preparación del proyecto. Se conserva la atribución disponible en las propiedades del archivo original cuando existe.

Como referencia institucional para validar códigos y nomenclatura se consultaron las fuentes oficiales del DANE:

- Geoportal DANE, página de descarga de datos geoestadísticos: https://www.dane.gov.co/files/geoportal-provisional/
- Servicio MGN municipal consultado: https://geoportal.dane.gov.co/mparcgis/rest/services/MGN2021/Serv_CapasMGN_2021/MapServer/317
- Servicio DIVIPOLA MGN 2025: https://geoportal.dane.gov.co/mparcgis/rest/services/Divipola/Serv_DIVIPOLA_MGN_2025/FeatureServer/317
- Conjunto oficial DIVIPOLA en datos.gov.co: https://www.datos.gov.co/resource/gdxc-w37w.json
- Términos de uso de datos abiertos IGAC: https://www.igac.gov.co/sites/default/files/transparencia/normograma/resolucion_616_de_2020.pdf

El conjunto DIVIPOLA publicado por DANE en datos.gov.co declara licencia Creative Commons Attribution-ShareAlike 4.0 International. La aplicación mostrará atribución a DANE/MGN y documentará que la geometría local es una extracción filtrada a partir del GeoJSON entregado para este proyecto. La aplicación no consulta el servicio remoto en el navegador: la geometría se empaqueta durante el build.
