const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
});

app.use(express.static(path.join(__dirname, "public")));

// ─── DATA ────────────────────────────────────────────────────────────────────

const CREATURES = {
  charizard: {
    id: "charizard",
    name: "Charizard",
    type: "fire",
    hp: 150,
    level: 76,
    pokeId: 6,
    emoji: "🔥",
    moves: [
      { id: "flamethrower", name: "Flamethrower", power: 45, pp: 10, type: "fire", effect: null },
      { id: "dragon_claw",  name: "Dragon Claw",  power: 40, pp: 12, type: "dragon", effect: null },
      { id: "air_slash",    name: "Air Slash",    power: 35, pp: 10, type: "flying", effect: { type: "flinch", chance: 0.3 } },
      { id: "fire_spin",    name: "Fire Spin",    power: 20, pp: 8,  type: "fire",   effect: { type: "burn",   chance: 0.4 } },
    ],
  },
  blastoise: { id: "blastoise", name: "Blastoise", type: "water", hp: 140, level: 72, pokeId: 9, emoji: "💧",
    moves: [
      { id: "hydro_pump",   name: "Hydro Pump",   power: 55, pp: 8,  type: "water", effect: null },
      { id: "ice_beam",     name: "Ice Beam",     power: 40, pp: 10, type: "ice",   effect: { type: "freeze", chance: 0.15 } },
      { id: "skull_bash",   name: "Skull Bash",   power: 45, pp: 8,  type: "normal",effect: null },
      { id: "rapid_spin",   name: "Rapid Spin",   power: 20, pp: 12, type: "normal",effect: { type: "cure",   chance: 1.0 } },
    ],
  },
  venusaur: { id: "venusaur", name: "Venusaur", type: "grass", hp: 145, level: 74, pokeId: 3, emoji: "🌿",
    moves: [
      { id: "solar_beam",   name: "Solar Beam",   power: 60, pp: 8,  type: "grass",  effect: null },
      { id: "sludge_bomb",  name: "Sludge Bomb",  power: 40, pp: 10, type: "poison", effect: { type: "poison", chance: 0.35 } },
      { id: "earthquake",   name: "Earthquake",   power: 50, pp: 8,  type: "ground", effect: null },
      { id: "leech_seed",   name: "Leech Seed",   power: 10, pp: 10, type: "grass",  effect: { type: "leech",  chance: 0.9 } },
    ],
  },
  pikachu: { id: "pikachu", name: "Pikachu", type: "electric", hp: 110, level: 65, pokeId: 25, emoji: "⚡",
    moves: [
      { id: "thunderbolt",  name: "Thunderbolt",  power: 50, pp: 10, type: "electric", effect: { type: "paralyze", chance: 0.2 } },
      { id: "thunder",      name: "Thunder",      power: 65, pp: 6,  type: "electric", effect: { type: "paralyze", chance: 0.4 } },
      { id: "iron_tail",    name: "Iron Tail",    power: 45, pp: 8,  type: "steel",    effect: null },
      { id: "quick_attack", name: "Quick Attack", power: 25, pp: 15, type: "normal",   effect: { type: "priority", chance: 1.0 } },
    ],
  },
  gengar: { id: "gengar", name: "Gengar", type: "ghost", hp: 120, level: 68, pokeId: 94, emoji: "👻",
    moves: [
      { id: "shadow_ball",  name: "Shadow Ball",  power: 50, pp: 10, type: "ghost",   effect: null },
      { id: "hypnosis",     name: "Hypnosis",     power: 5,  pp: 8,  type: "psychic", effect: { type: "sleep",  chance: 0.8 } },
      { id: "dream_eater",  name: "Dream Eater",  power: 55, pp: 6,  type: "psychic", effect: { type: "drain",  chance: 1.0 } },
      { id: "curse",        name: "Curse",        power: 0,  pp: 6,  type: "ghost",   effect: { type: "curse",  chance: 1.0 } },
    ],
  },
  lucario: { id: "lucario", name: "Lucario", type: "fighting", hp: 130, level: 70, pokeId: 448, emoji: "🥊",
    moves: [
      { id: "aura_sphere",  name: "Aura Sphere",  power: 50, pp: 10, type: "fighting", effect: null },
      { id: "close_combat", name: "Close Combat", power: 65, pp: 6,  type: "fighting", effect: null },
      { id: "extreme_speed",name: "Extreme Speed",power: 35, pp: 8,  type: "normal",   effect: { type: "priority", chance: 1.0 } },
      { id: "metal_claw",   name: "Metal Claw",   power: 30, pp: 12, type: "steel",    effect: null },
    ],
  },
  mewtwo: { id: "mewtwo", name: "Mewtwo", type: "psychic", hp: 160, level: 80, pokeId: 150, emoji: "🔮",
    moves: [
      { id: "psychic",      name: "Psychic",      power: 55, pp: 8,  type: "psychic", effect: { type: "confuse", chance: 0.2 } },
      { id: "psystrike",    name: "Psystrike",    power: 65, pp: 6,  type: "psychic", effect: null },
      { id: "aura_sphere2", name: "Aura Sphere",  power: 50, pp: 10, type: "fighting", effect: null },
      { id: "recover",      name: "Recover",      power: 0,  pp: 6,  type: "normal",  effect: { type: "heal",   chance: 1.0 } },
    ],
  },
  eevee: { id: "eevee", name: "Eevee", type: "normal", hp: 105, level: 60, pokeId: 133, emoji: "🦊",
    moves: [
      { id: "swift",        name: "Swift",        power: 40, pp: 12, type: "normal",  effect: null },
      { id: "bite",         name: "Bite",         power: 35, pp: 10, type: "dark",    effect: { type: "flinch", chance: 0.3 } },
      { id: "last_resort",  name: "Last Resort",  power: 70, pp: 4,  type: "normal",  effect: null },
      { id: "charm",        name: "Charm",        power: 0,  pp: 10, type: "fairy",   effect: { type: "weaken", chance: 1.0 } },
    ],
  },
};

// Type chart (attacker -> defender multipliers)
const TYPE_CHART = {
  fire:     { grass: 2, ice: 2, water: 0.5, fire: 0.5, rock: 0.5, dragon: 0.5 },
  water:    { fire: 2, ground: 2, rock: 2, water: 0.5, grass: 0.5, dragon: 0.5 },
  grass:    { water: 2, ground: 2, rock: 2, fire: 0.5, grass: 0.5, poison: 0.5, flying: 0.5, bug: 0.5, dragon: 0.5 },
  electric: { water: 2, flying: 2, electric: 0.5, grass: 0.5, dragon: 0.5, ground: 0 },
  psychic:  { fighting: 2, poison: 2, psychic: 0.5, dark: 0 },
  ghost:    { ghost: 2, psychic: 2, normal: 0 },
  fighting: { normal: 2, ice: 2, rock: 2, steel: 2, dark: 2, ghost: 0, psychic: 0.5, flying: 0.5, bug: 0.5, fairy: 0.5 },
  dragon:   { dragon: 2, steel: 0.5, fairy: 0 },
  ice:      { grass: 2, ground: 2, flying: 2, dragon: 2, water: 0.5, ice: 0.5 },
  dark:     { ghost: 2, psychic: 2, dark: 0.5, fighting: 0.5, fairy: 0.5 },
  steel:    { ice: 2, rock: 2, fairy: 2, fire: 0.5, water: 0.5, electric: 0.5, steel: 0.5 },
  poison:   { grass: 2, fairy: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0 },
  ground:   { fire: 2, electric: 2, poison: 2, rock: 2, steel: 2, grass: 0.5, bug: 0.5, flying: 0 },
  flying:   { grass: 2, fighting: 2, bug: 2, electric: 0.5, rock: 0.5, steel: 0.5 },
  normal:   {},
  fairy:    { fighting: 2, dragon: 2, dark: 2, fire: 0.5, poison: 0.5, steel: 0.5 },
  rock:     { fire: 2, ice: 2, flying: 2, bug: 2, fighting: 0.5, ground: 0.5, steel: 0.5 },
  bug:      { grass: 2, psychic: 2, dark: 2, fire: 0.5, flying: 0.5, fighting: 0.5, ghost: 0.5, steel: 0.5, fairy: 0.5 },
};

function getTypeMultiplier(attackType, defenderType) {
  const chart = TYPE_CHART[attackType] || {};
  return chart[defenderType] !== undefined ? chart[defenderType] : 1;
}

// ─── ROOMS ───────────────────────────────────────────────────────────────────

const rooms = {}; // roomCode -> room

function createRoom(code) {
  return {
    code,
    players: {},       // socketId -> player state
    playerOrder: [],   // [socketId, socketId]
    phase: "waiting",  // waiting | draft | battle | ended
    turn: 0,
    turnActions: {},   // socketId -> { moveId }
    turnTimer: null,
  };
}

function createPlayerState(socketId, name) {
  return {
    id: socketId,
    name,
    team: [],         // array of creature ids chosen
    activeIndex: 0,   // which creature is active
    creatures: {},    // id -> { ...creature, currentHp, status, statusTurns }
    ready: false,
  };
}

function initCreatures(team) {
  const creatures = {};
  team.forEach((id) => {
    const base = CREATURES[id];
    creatures[id] = {
      ...base,
      currentHp: base.hp,
      status: null,
      statusTurns: 0,
      weakened: false,
      moves: base.moves.map((m) => ({ ...m })),
      level: base.level,
      pokeId: base.pokeId,
    };
  });
  return creatures;
}

function generateCode() {
  return Math.random().toString(36).substring(2, 7).toUpperCase();
}

function getActiveCreature(player) {
  const id = player.team[player.activeIndex];
  return player.creatures[id];
}

function isAlive(creature) {
  return creature.currentHp > 0;
}

function nextAlive(player) {
  for (let i = player.activeIndex + 1; i < player.team.length; i++) {
    if (isAlive(player.creatures[player.team[i]])) {
      player.activeIndex = i;
      return true;
    }
  }
  return false;
}

function allDead(player) {
  return player.team.every((id) => !isAlive(player.creatures[id]));
}

// ─── BATTLE RESOLUTION ───────────────────────────────────────────────────────

function resolveTurn(room) {
  const [id1, id2] = room.playerOrder;
  const p1 = room.players[id1];
  const p2 = room.players[id2];
  const a1 = room.turnActions[id1];
  const a2 = room.turnActions[id2];

  const logs = [];

  // Process switches first (they happen before attacks)
  [{ player: p1, action: a1 }, { player: p2, action: a2 }].forEach(({ player, action }) => {
    if (action?.moveId === "__switch__") {
      const fromName = getActiveCreature(player).name;
      player.activeIndex = action.switchTo;
      const toName = getActiveCreature(player).name;
      logs.push({ type: "switch", text: `${player.name} trocou ${fromName} por ${toName}!` });
    }
  });

  function applyMove(attacker, defender, moveId) {
    const attackerCreature = getActiveCreature(attacker);
    const defenderCreature = getActiveCreature(defender);

    // Fainted
    if (!isAlive(attackerCreature)) {
      logs.push({ type: "info", text: `${attackerCreature.name} está fora de combate!` });
      return;
    }

    // Status blocks
    if (attackerCreature.status === "sleep") {
      attackerCreature.statusTurns--;
      if (attackerCreature.statusTurns <= 0) {
        attackerCreature.status = null;
        logs.push({ type: "wake", text: `${attackerCreature.name} acordou!` });
      } else {
        logs.push({ type: "status", text: `${attackerCreature.name} está dormindo...` });
        return;
      }
    }
    if (attackerCreature.status === "freeze") {
      if (Math.random() < 0.2) {
        attackerCreature.status = null;
        logs.push({ type: "wake", text: `${attackerCreature.name} descongelou!` });
      } else {
        logs.push({ type: "status", text: `${attackerCreature.name} está congelado!` });
        return;
      }
    }
    if (attackerCreature.status === "paralyze" && Math.random() < 0.25) {
      logs.push({ type: "status", text: `${attackerCreature.name} está paralisado e não pode se mover!` });
      return;
    }
    if (attackerCreature.status === "confuse") {
      if (Math.random() < 0.33) {
        const selfDmg = Math.floor(10 + Math.random() * 15);
        attackerCreature.currentHp = Math.max(0, attackerCreature.currentHp - selfDmg);
        logs.push({ type: "confuse", text: `${attackerCreature.name} se machucou na confusão! (${selfDmg} dano)` });
        if (!isAlive(attackerCreature)) return;
      }
    }

    const move = attackerCreature.moves.find((m) => m.id === moveId);
    if (!move) return;

    // Special moves (no damage)
    if (move.effect?.type === "heal") {
      const healAmt = Math.floor(attackerCreature.hp * 0.5);
      attackerCreature.currentHp = Math.min(attackerCreature.hp, attackerCreature.currentHp + healAmt);
      logs.push({ type: "heal", text: `${attackerCreature.name} usou ${move.name} e recuperou ${healAmt} HP!` });
      return;
    }
    if (move.effect?.type === "cure") {
      attackerCreature.status = null;
      attackerCreature.statusTurns = 0;
      logs.push({ type: "cure", text: `${attackerCreature.name} usou ${move.name} e se curou de status!` });
      return;
    }
    if (move.effect?.type === "weaken") {
      defenderCreature.weakened = true;
      logs.push({ type: "effect", text: `${attackerCreature.name} usou ${move.name}! ${defenderCreature.name} ficou enfraquecido!` });
      return;
    }
    if (move.effect?.type === "curse" && move.power === 0) {
      if (defenderCreature.status === null) {
        defenderCreature.status = "curse";
        defenderCreature.statusTurns = 5;
        logs.push({ type: "effect", text: `${attackerCreature.name} usou ${move.name}! ${defenderCreature.name} foi amaldiçoado!` });
      } else {
        logs.push({ type: "info", text: `${defenderCreature.name} já tem um status!` });
      }
      return;
    }

    if (move.power === 0) return;

    // Damage calculation
    let dmg = move.power + Math.floor(Math.random() * 10) - 3;
    if (defenderCreature.weakened) dmg = Math.floor(dmg * 1.3);
    const mult = getTypeMultiplier(move.type, defenderCreature.type);
    dmg = Math.floor(dmg * mult);
    dmg = Math.max(1, dmg);

    defenderCreature.currentHp = Math.max(0, defenderCreature.currentHp - dmg);

    let effectMsg = "";
    if (mult >= 2)       effectMsg = " É super efetivo!";
    else if (mult <= 0.5) effectMsg = " Não é muito efetivo...";
    else if (mult === 0)  effectMsg = " Não afetou...";

    // Drain (dream eater only works if target is asleep)
    if (move.effect?.type === "drain") {
      if (defenderCreature.status === "sleep") {
        const drain = Math.floor(dmg * 0.5);
        attackerCreature.currentHp = Math.min(attackerCreature.hp, attackerCreature.currentHp + drain);
        logs.push({ type: "damage", text: `${attackerCreature.name} usou ${move.name} em ${defenderCreature.name}! (${dmg} dano, drenou ${drain} HP)${effectMsg}` });
      } else {
        logs.push({ type: "miss", text: `${attackerCreature.name} usou ${move.name}, mas ${defenderCreature.name} não está dormindo!` });
      }
      return;
    }

    logs.push({ type: "damage", text: `${attackerCreature.name} usou ${move.name} em ${defenderCreature.name}! (${dmg} dano)${effectMsg}` });

    // Apply effect
    if (move.effect && move.effect.type !== "priority" && move.effect.type !== "drain" && Math.random() < move.effect.chance) {
      const eff = move.effect.type;
      if (!defenderCreature.status && ["burn","poison","paralyze","sleep","freeze","leech"].includes(eff)) {
        defenderCreature.status = eff;
        defenderCreature.statusTurns = eff === "sleep" ? 2 + Math.floor(Math.random() * 3) : 0;
        const effNames = { burn:"queimadura", poison:"envenenado", paralyze:"paralisia", sleep:"dormindo", freeze:"congelado", leech:"Leech Seed" };
        logs.push({ type: "effect", text: `${defenderCreature.name} ficou com ${effNames[eff]}!` });
      } else if (eff === "confuse" && defenderCreature.status !== "confuse") {
        defenderCreature.status = "confuse";
        logs.push({ type: "effect", text: `${defenderCreature.name} ficou confuso!` });
      } else if (eff === "flinch") {
        logs.push({ type: "effect", text: `${defenderCreature.name} recuou!` });
      }
    }
  }

  // Determine speed order (priority moves go first)
  const move1 = a1?.moveId === "__switch__" ? null : p1.creatures[p1.team[p1.activeIndex]]?.moves.find((m) => m.id === a1?.moveId);
  const move2 = a2?.moveId === "__switch__" ? null : p2.creatures[p2.team[p2.activeIndex]]?.moves.find((m) => m.id === a2?.moveId);
  const p1Priority = move1?.effect?.type === "priority";
  const p2Priority = move2?.effect?.type === "priority";

  let first, second, firstAction, secondAction;
  if (p1Priority && !p2Priority) {
    [first, second, firstAction, secondAction] = [p1, p2, a1, a2];
  } else if (p2Priority && !p1Priority) {
    [first, second, firstAction, secondAction] = [p2, p1, a2, a1];
  } else {
    // Random speed tiebreak
    if (Math.random() < 0.5) {
      [first, second, firstAction, secondAction] = [p1, p2, a1, a2];
    } else {
      [first, second, firstAction, secondAction] = [p2, p1, a2, a1];
    }
  }

  applyMove(first, second, firstAction?.moveId);
  if (!allDead(second)) {
    applyMove(second, first, secondAction?.moveId);
  }

  // End-of-turn status damage
  [p1, p2].forEach((player) => {
    const cr = getActiveCreature(player);
    if (!isAlive(cr)) return;
    if (cr.status === "burn") {
      const dmg = Math.floor(cr.hp * 0.1);
      cr.currentHp = Math.max(0, cr.currentHp - dmg);
      logs.push({ type: "status", text: `${cr.name} sofreu dano de queimadura! (${dmg})` });
    }
    if (cr.status === "poison") {
      const dmg = Math.floor(cr.hp * 0.1);
      cr.currentHp = Math.max(0, cr.currentHp - dmg);
      logs.push({ type: "status", text: `${cr.name} sofreu dano de veneno! (${dmg})` });
    }
    if (cr.status === "leech") {
      const dmg = Math.floor(cr.hp * 0.08);
      cr.currentHp = Math.max(0, cr.currentHp - dmg);
      logs.push({ type: "status", text: `${cr.name} perdeu HP por Leech Seed! (${dmg})` });
    }
    if (cr.status === "curse") {
      const dmg = Math.floor(cr.hp * 0.25);
      cr.currentHp = Math.max(0, cr.currentHp - dmg);
      cr.statusTurns--;
      if (cr.statusTurns <= 0) cr.status = null;
      logs.push({ type: "status", text: `${cr.name} sofreu dano da maldição! (${dmg})` });
    }
  });

  // Switch to next alive creature if needed
  [p1, p2].forEach((player) => {
    const cr = getActiveCreature(player);
    if (!isAlive(cr)) {
      if (nextAlive(player)) {
        const next = getActiveCreature(player);
        logs.push({ type: "switch", text: `${player.name} enviou ${next.name}!` });
      }
    }
  });

  room.turn++;
  room.turnActions = {};

  // Check win
  let winner = null;
  if (allDead(p1) && allDead(p2)) {
    winner = "draw";
    logs.push({ type: "end", text: "Empate! Ambos perderam todas as criaturas!" });
  } else if (allDead(p1)) {
    winner = p2.id;
    logs.push({ type: "end", text: `${p2.name} venceu a batalha!` });
  } else if (allDead(p2)) {
    winner = p1.id;
    logs.push({ type: "end", text: `${p1.name} venceu a batalha!` });
  }

  return { logs, winner };
}

function getBattleState(room) {
  const state = {};
  room.playerOrder.forEach((id) => {
    const p = room.players[id];
    state[id] = {
      name: p.name,
      activeIndex: p.activeIndex,
      team: p.team.map((cid) => {
        const c = p.creatures[cid];
        return {
          id: cid,
          name: c.name,
          emoji: c.emoji,
          type: c.type,
          hp: c.hp,
          level: c.level,
          pokeId: c.pokeId,
          currentHp: c.currentHp,
          status: c.status,
          moves: c.moves,
        };
      }),
    };
  });
  return state;
}

// ─── SOCKET.IO ───────────────────────────────────────────────────────────────

io.on("connection", (socket) => {
  console.log(`[+] Connected: ${socket.id}`);

  // Create room
  socket.on("create_room", ({ name }) => {
    const code = generateCode();
    const room = createRoom(code);
    rooms[code] = room;
    const player = createPlayerState(socket.id, name || "Jogador 1");
    room.players[socket.id] = player;
    room.playerOrder.push(socket.id);
    socket.join(code);
    socket.data.roomCode = code;
    socket.emit("room_created", { code, playerId: socket.id });
    console.log(`[Room] ${code} created by ${name}`);
  });

  // Join room
  socket.on("join_room", ({ code, name }) => {
    const room = rooms[code];
    if (!room) return socket.emit("error", { message: "Sala não encontrada!" });
    if (room.playerOrder.length >= 2) return socket.emit("error", { message: "Sala cheia!" });
    if (room.phase !== "waiting") return socket.emit("error", { message: "Batalha já iniciada!" });

    const player = createPlayerState(socket.id, name || "Jogador 2");
    room.players[socket.id] = player;
    room.playerOrder.push(socket.id);
    socket.join(code);
    socket.data.roomCode = code;

    room.phase = "draft";
    io.to(code).emit("room_joined", {
      playerId: socket.id,
      players: room.playerOrder.map((id) => ({ id, name: room.players[id].name })),
    });
    io.to(code).emit("phase_draft", {
      creatures: Object.values(CREATURES).map((c) => ({
        id: c.id, name: c.name, type: c.type, hp: c.hp, emoji: c.emoji, level: c.level, pokeId: c.pokeId, moves: c.moves,
      })),
    });
    console.log(`[Room] ${code}: ${name} joined, draft phase started`);
  });

  // Draft: choose team
  socket.on("choose_team", ({ team }) => {
    const code = socket.data.roomCode;
    const room = rooms[code];
    if (!room || room.phase !== "draft") return;
    const player = room.players[socket.id];
    if (!player) return;
    if (team.length !== 3) return socket.emit("error", { message: "Escolha exatamente 3 criaturas!" });
    if (new Set(team).size !== 3) return socket.emit("error", { message: "Escolha criaturas diferentes!" });

    player.team = team;
    player.creatures = initCreatures(team);
    player.ready = true;

    io.to(code).emit("player_ready", { playerId: socket.id, name: player.name });

    const allReady = room.playerOrder.every((id) => room.players[id].ready);
    if (allReady) {
      room.phase = "battle";
      io.to(code).emit("phase_battle", {
        state: getBattleState(room),
        turn: room.turn,
      });
      console.log(`[Room] ${code}: Battle started!`);
    }
  });

  // Battle: switch pokemon (counts as the turn action)
  socket.on("switch_pokemon", ({ toIndex }) => {
    const code = socket.data.roomCode;
    const room = rooms[code];
    if (!room || room.phase !== "battle") return;
    const player = room.players[socket.id];
    if (!player) return;
    if (room.turnActions[socket.id]) return; // already chose
    if (toIndex < 0 || toIndex >= player.team.length) return;
    const target = player.creatures[player.team[toIndex]];
    if (!target || target.currentHp <= 0) return socket.emit("error", { message: "Esse pokémon está fora de combate!" });
    if (toIndex === player.activeIndex) return socket.emit("error", { message: "Esse pokémon já está em campo!" });

    // Switch is a "pass" move — no damage dealt, just swap active
    room.turnActions[socket.id] = { moveId: "__switch__", switchTo: toIndex };
    socket.emit("move_chosen", { moveId: "__switch__" });
    io.to(code).emit("waiting_for", {
      waiting: room.playerOrder.filter((id) => !room.turnActions[id]).map((id) => room.players[id].name),
    });

    const bothChose = room.playerOrder.every((id) => room.turnActions[id]);
    if (bothChose) {
      if (room.turnTimer) clearTimeout(room.turnTimer);
      const { logs, winner } = resolveTurn(room);
      const newState = getBattleState(room);
      io.to(code).emit("turn_result", { logs, state: newState, turn: room.turn });
      if (winner) {
        room.phase = "ended";
        io.to(code).emit("battle_ended", {
          winner: winner === "draw" ? null : winner,
          winnerName: winner === "draw" ? null : room.players[winner]?.name,
          draw: winner === "draw",
        });
      }
    } else {
      room.turnTimer = setTimeout(() => {
        room.playerOrder.forEach((id) => {
          if (!room.turnActions[id]) {
            const p = room.players[id];
            const cr = getActiveCreature(p);
            const move = cr.moves.find(m => m.power > 0) || cr.moves[0];
            room.turnActions[id] = { moveId: move.id };
          }
        });
        const { logs, winner } = resolveTurn(room);
        const newState = getBattleState(room);
        io.to(code).emit("turn_result", { logs, state: newState, turn: room.turn });
        if (winner) {
          room.phase = "ended";
          io.to(code).emit("battle_ended", {
            winner: winner === "draw" ? null : winner,
            winnerName: winner === "draw" ? null : room.players[winner]?.name,
            draw: winner === "draw",
          });
        }
      }, 30000);
    }
  });

  // Battle: choose move
  socket.on("choose_move", ({ moveId }) => {
    const code = socket.data.roomCode;
    const room = rooms[code];
    if (!room || room.phase !== "battle") return;
    const player = room.players[socket.id];
    if (!player) return;
    if (room.turnActions[socket.id]) return; // already chose

    room.turnActions[socket.id] = { moveId };
    socket.emit("move_chosen", { moveId });
    io.to(code).emit("waiting_for", {
      waiting: room.playerOrder.filter((id) => !room.turnActions[id]).map((id) => room.players[id].name),
    });

    // Both chose — resolve
    const bothChose = room.playerOrder.every((id) => room.turnActions[id]);
    if (bothChose) {
      if (room.turnTimer) clearTimeout(room.turnTimer);
      const { logs, winner } = resolveTurn(room);
      const newState = getBattleState(room);

      io.to(code).emit("turn_result", { logs, state: newState, turn: room.turn });

      if (winner) {
        room.phase = "ended";
        io.to(code).emit("battle_ended", {
          winner: winner === "draw" ? null : winner,
          winnerName: winner === "draw" ? null : room.players[winner]?.name,
          draw: winner === "draw",
        });
      }
    } else {
      // 30s timeout for the other player
      room.turnTimer = setTimeout(() => {
        room.playerOrder.forEach((id) => {
          if (!room.turnActions[id]) {
            const p = room.players[id];
            const cr = getActiveCreature(p);
            const move = cr.moves.find(m => m.power > 0) || cr.moves[0];
            room.turnActions[id] = { moveId: move.id };
          }
        });
        const { logs, winner } = resolveTurn(room);
        const newState = getBattleState(room);
        io.to(code).emit("turn_result", { logs, state: newState, turn: room.turn });
        if (winner) {
          room.phase = "ended";
          io.to(code).emit("battle_ended", {
            winner: winner === "draw" ? null : winner,
            winnerName: winner === "draw" ? null : room.players[winner]?.name,
            draw: winner === "draw",
          });
        }
      }, 30000);
    }
  });

  // Rematch
  socket.on("request_rematch", () => {
    const code = socket.data.roomCode;
    const room = rooms[code];
    if (!room || room.phase !== "ended") return;

    // Reset room
    room.phase = "draft";
    room.turn = 0;
    room.turnActions = {};
    room.playerOrder.forEach((id) => {
      room.players[id].team = [];
      room.players[id].creatures = {};
      room.players[id].activeIndex = 0;
      room.players[id].ready = false;
    });

    io.to(code).emit("phase_draft", {
      creatures: Object.values(CREATURES).map((c) => ({
        id: c.id, name: c.name, type: c.type, hp: c.hp, emoji: c.emoji, level: c.level, pokeId: c.pokeId, moves: c.moves,
      })),
    });
  });

  // Disconnect
  socket.on("disconnect", () => {
    const code = socket.data.roomCode;
    if (!code || !rooms[code]) return;
    const room = rooms[code];
    io.to(code).emit("player_disconnected", { name: room.players[socket.id]?.name });
    delete rooms[code];
    console.log(`[-] ${socket.id} disconnected, room ${code} closed`);
  });
});

// ─── START ────────────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`\n🎮 Pokémon Battle Online`);
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}\n`);
});
