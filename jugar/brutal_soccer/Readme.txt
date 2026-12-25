BRUTAL SOCCER - versión para Godot
==================================

Fútbol arcade 11 contra 11, visto desde arriba y sin cuartel: segadas, sangre,
camillas y penaltis. Gana el primero que marca cinco goles.


AUTOR
-----
© 2026 Jordi Sala - msxnake
Web: https://asmazing.com


TRES VERSIONES
--------------
NORMAL, la del MSX2; ENHANCED, con los gráficos rehechos a 4 veces más
resolución; y ARCADE, con pixel art de recreativa de los 90 dibujado con IA
(Nano Banana, de Google). Se juega igual en las tres. Se cambia con izquierda o derecha en la
portada, o con F2 en plena partida.


CÓMO ABRIRLO
------------
1. Descarga Godot 4.7 o posterior de https://godotengine.org
2. En Godot, pulsa «Importar» y elige el archivo project.godot.
3. Pulsa F5 para jugar.


CONTROLES
---------
                      Teclado             Mando
Correr y apuntar      Flechas o W A S D   Cruceta o palanca
Con el balón
  Pase corto          Espacio, toque      A
  Golpe raso fuerte   Espacio, mantenido  A
  Disparo alto        M, toque            X o B
  Disparo alto fuerte M, mantenido        X o B
Sin el balón
  Segada              Espacio             A
  Cambiar y esprintar M, mantenida        X o B
Balón alto que llega  Espacio pasa de cabeza y M remata

P: pausa. Esc: pausa y, otra vez, volver a la portada. F11: pantalla completa.


QUÉ HAY DENTRO
--------------
scripts/partido.gd ... las reglas, pasadas de la ROM de MSX2
scripts/ajustes.gd ... tiempos, distancias y probabilidades
scripts/main.gd ...... la pantalla, los mandos y el sonido
scripts/vista.gd ..... lo que se ve en cada paso
scripts/normal.gd .... el dibujo de NORMAL
scripts/mejorada.gd .. el dibujo de ENHANCED y ARCADE
data/partido.json .... tablas, nombres y posiciones
assets/ .............. los gráficos y el sonido


LICENCIA DE GODOT
-----------------
Godot Engine se distribuye con licencia MIT.
Copyright (c) 2014-present Godot Engine contributors.
Copyright (c) 2007-2014 Juan Linietsky, Ariel Manzur.
Texto completo: https://godotengine.org/license
