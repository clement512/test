#!/bin/bash
# images de la série Mexique (dossier partagé par les 4 parties)
cd "$(dirname "$0")/../.."
P=projects/mexique_img
python3 tools/commons.py $P \
 tenoch "search:Maqueta Tenochtitlan Museo Nacional de Antropologia" \
 tenoch2 "wiki:en:Tenochtitlan" \
 olmec "wiki:en:Olmec colossal heads" \
 maize "wiki:en:Teosinte" \
 teoti "wiki:en:Teotihuacan" \
 sol "wiki:en:Pyramid of the Sun" \
 palenque "wiki:en:Palenque" \
 chichen "wiki:en:Chichen Itza" \
 dresden "wiki:en:Dresden Codex" \
 mendoza "wiki:en:Codex Mendoza" \
 flag "wiki:en:Flag of Mexico" \
 chinampa "wiki:en:Chinampa" \
 sunstone "wiki:en:Aztec calendar stone" \
 templo "wiki:en:Templo Mayor" \
 tzompantli "wiki:en:Tzompantli" \
 moctezuma "wiki:en:Moctezuma II" \
 cortes "wiki:en:Hernán Cortés" \
 malinche "wiki:en:La Malinche" \
 lienzo "wiki:en:Lienzo de Tlaxcala" \
 conquista "wiki:en:Spanish conquest of the Aztec Empire" \
 noche "wiki:en:La Noche Triste" \
 smallpox "search:Florentine Codex smallpox" \
 siege "wiki:en:Fall of Tenochtitlan" \
 cathedral "wiki:en:Mexico City Metropolitan Cathedral" \
 guadalupe "wiki:en:Our Lady of Guadalupe" \
 peso "wiki:en:Spanish dollar" \
 galleon "wiki:en:Manila galleon" \
 castas "wiki:en:Casta painting" \
 guanajuato "wiki:en:Guanajuato City" \
 hidalgo "wiki:en:Miguel Hidalgo y Costilla" \
 grito "wiki:en:Cry of Dolores" \
 alhondiga "wiki:en:Alhóndiga de Granaditas" \
 morelos "wiki:en:José María Morelos" \
 iturbide "wiki:en:Agustín de Iturbide" \
 santaanna "wiki:en:Antonio López de Santa Anna" \
 alamo "wiki:en:Battle of the Alamo" \
 chapultepec "wiki:en:Battle of Chapultepec" \
 ninos "wiki:en:Niños Héroes" \
 gold "wiki:en:California Gold Rush" \
 juarez "wiki:en:Benito Juárez" \
 puebla "wiki:en:Battle of Puebla" \
 maximilien "wiki:en:Maximilian I of Mexico" \
 manet "wiki:en:The Execution of Emperor Maximilian" \
 diaz "wiki:en:Porfirio Díaz" \
 train "wiki:en:Ferrocarril Mexicano" \
 madero "wiki:en:Francisco I. Madero" \
 huerta "wiki:en:Victoriano Huerta" \
 villa "wiki:en:Pancho Villa" \
 zapata "wiki:en:Emiliano Zapata" \
 soldadera "wiki:en:Soldadera" \
 villazapata "search:Villa Zapata Palacio Nacional 1914" \
 constitution "wiki:en:Constitution of Mexico" \
 cardenas "wiki:en:Lázaro Cárdenas" \
 petroleo "wiki:en:Mexican oil expropriation" \
 tlatelolco "wiki:en:Tlatelolco massacre" \
 olymp "wiki:en:1968 Summer Olympics" \
 quake85 "wiki:en:1985 Mexico City earthquake" \
 nafta "wiki:en:North American Free Trade Agreement" \
 ezln "wiki:en:Zapatista Army of National Liberation" \
 fox "wiki:en:Vicente Fox" \
 sheinbaum "wiki:en:Claudia Sheinbaum" \
 cdmx "wiki:en:Mexico City" \
 angel "wiki:en:Angel of Independence" \
 muertos "wiki:en:Day of the Dead" \
 zocalo "wiki:en:Zócalo"
