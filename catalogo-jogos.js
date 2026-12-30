/* Catálogo editorial. Não contém arquivos de jogos nem confirma disponibilidade de downloads. */
const catalogoExterno = "https://retrogametalk.com/repo/?search=digimon";
const fonteCatalogo = "https://wikimon.net/List_of_Video_Games";
const catalogoJogos = [
  {
    "console": "WonderSwan",
    "id": "digital-monster-ws",
    "titulo": "Digital Monster Ver. WonderSwan",
    "descricao": "Simulação de criação de Digimon."
  },
  {
    "console": "WonderSwan",
    "id": "digital-partner",
    "titulo": "Digimon Adventure 02: Digital Partner",
    "descricao": "Uma aventura portátil inspirada em Digimon Adventure 02."
  },
  {
    "console": "WonderSwan",
    "id": "digimon-medley",
    "titulo": "Digimon Tamers: Digimon Medley",
    "descricao": "Uma aventura que reúne histórias de diferentes temporadas do anime."
  },
  {
    "console": "WonderSwan",
    "id": "battle-spirit-ws",
    "titulo": "Digimon Tamers: Battle Spirit",
    "descricao": "Jogo de luta em que Digimon se enfrentam em arenas."
  },
  {
    "console": "WonderSwan",
    "id": "battle-spirit-15",
    "titulo": "Digimon Tamers: Battle Spirit Ver. 1.5",
    "descricao": "Versão ampliada do jogo de luta Battle Spirit."
  },
  {
    "console": "WonderSwan",
    "id": "battle-spirit-frontier-ws",
    "titulo": "Digimon Frontier: Battle Spirit",
    "descricao": "Combates inspirados nos guerreiros de Digimon Frontier."
  },
  {
    "console": "WonderSwan",
    "id": "digital-monster-card-wsc",
    "titulo": "Digital Monster Card Game Ver. WSC",
    "descricao": "Jogo de cartas digitais para WonderSwan Color."
  },
  {
    "console": "WonderSwan",
    "id": "digital-monster-d-project",
    "titulo": "Digital Monster: D-Project",
    "descricao": "RPG que combina criação, evolução e batalhas de Digimon."
  },
  {
    "console": "Game Boy Advance",
    "id": "battle-spirit-gba",
    "titulo": "Digimon Battle Spirit",
    "descricao": "Jogo de luta com personagens de diferentes temporadas."
  },
  {
    "console": "Game Boy Advance",
    "id": "battle-spirit-2-gba",
    "titulo": "Digimon Battle Spirit 2",
    "descricao": "Jogo de luta inspirado em Digimon Frontier."
  },
  {
    "console": "Game Boy Advance",
    "id": "digimon-racing",
    "titulo": "Digimon Racing",
    "descricao": "Corridas de kart com Digimon e pistas temáticas."
  },
  {
    "console": "Nintendo DS",
    "id": "digimon-world-ds",
    "titulo": "Digimon World DS (Digimon Story)",
    "descricao": "RPG de coleta e evolução de Digimon com batalhas por turnos."
  },
  {
    "console": "Nintendo DS",
    "id": "digimon-world-dawn",
    "titulo": "Digimon World Dawn",
    "descricao": "Uma das duas aventuras complementares de Digimon Story: Sunburst/Moonlight."
  },
  {
    "console": "Nintendo DS",
    "id": "digimon-world-dusk",
    "titulo": "Digimon World Dusk",
    "descricao": "A edição complementar de Digimon World Dawn."
  },
  {
    "console": "Nintendo DS",
    "id": "digimon-world-championship",
    "titulo": "Digimon World Championship",
    "descricao": "Criação, treinamento e competições de Digimon."
  },
  {
    "console": "Nintendo DS",
    "id": "digimon-story-lost-evolution",
    "titulo": "Digimon Story: Lost Evolution",
    "descricao": "RPG da série Story lançado originalmente no Japão."
  },
  {
    "console": "Nintendo DS",
    "id": "digimon-xros-wars-red",
    "titulo": "Digimon Story: Super Xros Wars Red",
    "descricao": "Uma das duas versões da aventura de Digimon Xros Wars."
  },
  {
    "console": "Nintendo DS",
    "id": "digimon-xros-wars-blue",
    "titulo": "Digimon Story: Super Xros Wars Blue",
    "descricao": "Versão complementar de Super Xros Wars Red."
  },
  {
    "console": "PSP",
    "id": "digimon-world-redigitize",
    "titulo": "Digimon World Re:Digitize",
    "descricao": "RPG com criação e treinamento de parceiros no Mundo Digital."
  },
  {
    "console": "PSP",
    "id": "digimon-adventure-psp",
    "titulo": "Digimon Adventure",
    "descricao": "RPG que revisita a aventura da primeira série animada."
  },
  {
    "console": "PSP",
    "id": "digivice-portable",
    "titulo": "Digivice Ver. Portable",
    "descricao": "Adaptação digital da experiência dos dispositivos Digivice."
  },
  {
    "console": "PlayStation",
    "id": "digimon-world-ps1",
    "titulo": "Digimon World",
    "descricao": "Aventura de criação e treinamento de um parceiro Digimon na Ilha Arquivo."
  },
  {
    "console": "PlayStation",
    "id": "digimon-world-3",
    "titulo": "Digimon World 3",
    "descricao": "RPG com exploração do Mundo Digital e batalhas por turnos."
  },
  {
    "console": "PlayStation",
    "id": "digimon-rumble-arena",
    "titulo": "Digimon Rumble Arena (Battle Evolution)",
    "descricao": "Jogo de luta com Digimon das temporadas iniciais."
  },
  {
    "console": "PlayStation",
    "id": "digimon-digital-card-battle",
    "titulo": "Digimon Digital Card Battle (Digital Card Arena)",
    "descricao": "Jogo de batalhas com cartas e decks de Digimon."
  },
  {
    "console": "PlayStation",
    "id": "digimon-world-digital-card-battle",
    "titulo": "Digimon World: Digital Card Battle",
    "descricao": "O título japonês de cartas anterior ao Digital Card Arena."
  },
  {
    "console": "PlayStation",
    "id": "pocket-digimon-world-fire",
    "titulo": "Pocket Digimon World (Fire Battle Disc)",
    "descricao": "Jogo de criação de Digimon com integração ao PocketStation."
  },
  {
    "console": "PlayStation",
    "id": "pocket-digimon-world-wind",
    "titulo": "Pocket Digimon World: Wind Battle Disc",
    "descricao": "Edição da série Pocket Digimon World com temática de vento."
  },
  {
    "console": "PlayStation",
    "id": "pocket-digimon-world-cool-nature",
    "titulo": "Pocket Digimon World: Cool & Nature Battle Disc",
    "descricao": "Edição da série Pocket Digimon World com temática de gelo e natureza."
  },
  {
    "console": "PlayStation",
    "id": "digimon-park",
    "titulo": "Digimon Park",
    "descricao": "Título japonês da franquia Digimon para PlayStation."
  },
  {
    "console": "PlayStation",
    "id": "pocket-culumon",
    "titulo": "Digimon Tamers: Pocket Culumon",
    "descricao": "Título da linha Pocket com o personagem Culumon."
  },
  {
    "console": "PlayStation 2",
    "id": "digimon-rumble-arena-2",
    "titulo": "Digimon Rumble Arena 2 (Battle Chronicle)",
    "descricao": "Jogo de luta em arenas com vários Digimon."
  },
  {
    "console": "PlayStation 2",
    "id": "digimon-world-4",
    "titulo": "Digimon World 4 (Digimon World X)",
    "descricao": "Aventura de ação e RPG com exploração de masmorras."
  },
  {
    "console": "PlayStation 2",
    "id": "digimon-world-data-squad",
    "titulo": "Digimon World Data Squad (Savers: Another Mission)",
    "descricao": "RPG baseado na temporada Digimon Savers."
  }
];
const spritesCatalogo = {
  "WonderSwan": "patamon-wonderswan.gif",
  "Game Boy Advance": "patamon-gba.gif",
  "Nintendo DS": "patamon-ds.gif",
  "PSP": "patamon-psp.gif",
  "PlayStation": "patamon-ps1.gif",
  "PlayStation 2": "patamon-ps2.gif"
};
