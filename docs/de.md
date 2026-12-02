# Varta Storage

Lokale Anzeige Ihrer VARTA pulse / element Batterie: Ladestand, Lade- und Entladeleistung, Netzleistung.

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen, suchen Sie **Varta Storage** und klicken Sie auf **Installieren**.

## Konfiguration

Tragen Sie die **Adresse der Batterie** ein (die lokale IP-Adresse der Batterie, zum Beispiel `192.168.1.50`) und nutzen Sie **Verbindung testen**. Optional: das Aktualisierungsintervall (mindestens eine Minute) und die Schwelle für niedrigen Ladestand (standardmäßig 20 %). Alles bleibt in Ihrem lokalen Netzwerk: kein Konto, keine Cloud.

## Verwendung

Legen Sie das Gerät **VARTA battery** aus den gefundenen Geräten an. Es liefert den Ladestand (%), die Ladeleistung (W), die Entladeleistung (W) und die Netzleistung (W, positiv bei Bezug). Die Werte stammen von der lokalen XML-Seite der Batterie `/cgi/ems_data.xml`.

## Szenen und Dashboards

- Auslöser **Batterie niedrig**: wird einmal ausgelöst, wenn der Ladestand unter die Schwelle fällt (Variablen `soc`, `threshold`).
- Auslöser **Batterie nicht erreichbar**: wird nach drei fehlgeschlagenen Abfragen in Folge ausgelöst.
- Aktion **Batterie jetzt lesen**: liest sofort und liefert `soc`, `battery_power` und `grid_power`.
- Widget **Batteriestatus**: Ladeanzeige, Lade- und Entladeleistung, Verbindung, Aktualisieren-Taste.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder öffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-varta-storage/issues).
