# Varta Storage

Lee en local tu batería VARTA pulse / element: carga, potencia de carga y descarga, potencia de red.

## Instalación

En Gladys, abre **Integraciones**, luego la tienda de integraciones externas, busca **Varta Storage** y haz clic en **Instalar**.

## Configuración

Rellena **Dirección de la batería** (la dirección IP local de la batería, por ejemplo `192.168.1.50`) y usa **Probar la conexión**. Opcional: el intervalo de actualización (mínimo un minuto) y el umbral de carga baja (20 % por defecto). Todo queda en tu red local: sin cuenta ni nube.

## Uso

Crea el dispositivo **VARTA battery** a partir de los dispositivos descubiertos. Expone el nivel de la batería (%), la potencia de carga (W), la potencia de descarga (W) y la potencia de red (W, positiva al importar). Los valores proceden de la página XML local de la batería `/cgi/ems_data.xml`.

## Escenas y paneles

- Disparador **Batería baja**: se activa una vez cuando la carga baja del umbral (variables `soc`, `threshold`).
- Disparador **Batería inaccesible**: se activa tras tres lecturas fallidas seguidas.
- Acción **Leer la batería ahora**: lee de inmediato y devuelve `soc`, `battery_power` y `grid_power`.
- Widget **Estado de la batería**: medidor de carga, potencia de carga y descarga, conexión, botón de actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunta en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abre una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-varta-storage/issues).
