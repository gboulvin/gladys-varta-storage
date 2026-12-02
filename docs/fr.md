# Varta Storage

Lisez en local votre batterie VARTA pulse / element : charge, puissance de charge et de décharge, puissance réseau.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes, cherchez **Varta Storage** et cliquez sur **Installer**.

## Configuration

Renseignez **Adresse de la batterie** (l'adresse IP locale de la batterie, par exemple `192.168.1.50`), puis utilisez **Tester la connexion**. Facultatif : l'intervalle de rafraîchissement (une minute minimum) et le seuil de charge faible (20 % par défaut). Tout reste sur votre réseau local : ni compte, ni cloud.

## Utilisation

Créez l'appareil **VARTA battery** depuis les appareils découverts. Il expose le niveau de la batterie (%), la puissance de charge (W), la puissance de décharge (W) et la puissance réseau (W, positive en soutirage). Les valeurs viennent de la page XML locale de la batterie `/cgi/ems_data.xml`.

## Scènes et tableaux de bord

- Déclencheur **Batterie faible** : se déclenche une fois quand la charge passe sous le seuil (variables `soc`, `threshold`).
- Déclencheur **Batterie injoignable** : se déclenche après trois lectures échouées de suite.
- Action **Lire la batterie maintenant** : lit immédiatement et renvoie `soc`, `battery_power` et `grid_power`.
- Widget **État de la batterie** : jauge de charge, puissance de charge et de décharge, connexion, bouton de rafraîchissement.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-varta-storage/issues).
