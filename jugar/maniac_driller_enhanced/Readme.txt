MANIAC DRILLER - versión para Godot
===================================

Bruno, el minero, baja a la vieja mina a por 152 gemas y un cofre para salvar
a su aldea, Valderroca. Son 23 salas: la mina, la cueva de cristal, la mina
inundada y el fondo de lava.


AUTOR
-----
© 2026 Jordi Sala - msxnake
Web: https://asmazing.com


DOS VERSIONES
-------------
NORMAL, la del MSX, y ENHANCED, con los gráficos rehechos a 4 veces más
resolución. Se juega igual en las dos. Se cambia en el menú (VERSIÓN) o con F2
en plena partida. F11: pantalla completa.


MOTOR
-----
El juego se diseñó con Asmazing Studio, el estudio de Jordi para crear
videojuegos 2D y exportarlos a MSX y a la web. De ahí salen las salas, los
gráficos, las reglas y el sonido. El original es una ROM para MSX2 y MSX2+,
que se descarga gratis en https://asmazing.com

Esta versión funciona con Godot Engine 4.7, un motor libre y gratuito
(https://godotengine.org). Las reglas del original se han reescrito en
GDScript, el lenguaje de Godot, a 60 pasos por segundo como en el MSX.


CÓMO ABRIRLO
------------
1. Descarga Godot 4.7 o posterior de https://godotengine.org
2. Descomprime este .zip en una carpeta.
3. En Godot, pulsa «Importar» y elige el archivo project.godot.
4. Pulsa F5 para jugar.


CONTROLES
---------
Flechas ........ andar y trepar
Espacio ........ saltar (otra vez en el aire, doble salto)
M .............. picar; delante de una palanca, la enciende
Mando .......... cruceta o palanca, A para saltar, X o B para picar

En el menú CONTROLES puedes pasar a las teclas O P Q A o elegir las tuyas.
Se gana al tocar el cofre con las 152 gemas recogidas.


QUÉ HAY DENTRO
--------------
scripts/mina.gd .... las reglas del juego
scripts/main.gd .... la pantalla, los mandos y el sonido
data/juego.json .... las salas, los enemigos y los menús
assets/ ............ los gráficos y el sonido


LICENCIA DE GODOT
-----------------
Godot Engine se distribuye con licencia MIT.
Copyright (c) 2014-present Godot Engine contributors.
Copyright (c) 2007-2014 Juan Linietsky, Ariel Manzur.
Texto completo: https://godotengine.org/license


===================================
ENGLISH
===================================

MANIAC DRILLER - Godot version
© 2026 Jordi Sala - msxnake - https://asmazing.com

Bruno the miner goes down the old mine for 152 gems and a chest to save his
village. The game was designed with Asmazing Studio, Jordi's tool for making
2D games and exporting them to MSX and the web; the original is an MSX2 ROM.
This version runs on Godot Engine 4.7 (https://godotengine.org, MIT licence),
with the original rules rewritten in GDScript.

To play: unzip, import project.godot in Godot 4.7 or later and press F5.
Arrows: walk and climb. Space: jump (again in the air: double jump).
M: dig, or switch a lever. Gamepads work too. In-game text is in Spanish.
