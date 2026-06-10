const socket = io();

// ── CONFIGURAÇÕES ─────────────────────────────────────────
// URLs dos GIFs animados da geração 5 (Pokémon Showdown)
const GIF_FRENTE = nome => `https://play.pokemonshowdown.com/sprites/gen5ani/${nome}.gif`;
const GIF_COSTAS = nome => `https://play.pokemonshowdown.com/sprites/gen5ani-back/${nome}.gif`;

// Configuração de animação por tipo de movimento
const ANIM_POR_TIPO = {
  fire:     { cor: "#ff6600", particula: "🔥", tremida: "shake-h", flash: "flash-orange" },
  water:    { cor: "#4fc3f7", particula: "💧", tremida: "shake-h", flash: "flash-blue"   },
  grass:    { cor: "#69f0ae", particula: "🍃", tremida: "shake-h", flash: "flash-green"  },
  electric: { cor: "#f7c948", particula: "⚡", tremida: "shake-v", flash: "flash-yellow" },
  psychic:  { cor: "#ce93d8", particula: "🔮", tremida: "shake-v", flash: "flash-purple" },
  ghost:    { cor: "#9575cd", particula: "💀", tremida: "shake-v", flash: "flash-purple" },
  fighting: { cor: "#ff6b6b", particula: "💥", tremida: "shake-h", flash: "flash-red"   },
  dragon:   { cor: "#7c4dff", particula: "🐉", tremida: "shake-h", flash: "flash-purple" },
  ice:      { cor: "#80deea", particula: "❄️", tremida: "shake-h", flash: "flash-blue"  },
  dark:     { cor: "#4e342e", particula: "🌑", tremida: "shake-h", flash: "flash-dark"  },
  normal:   { cor: "#bdbdbd", particula: "💫", tremida: "shake-h", flash: "flash-white" },
  poison:   { cor: "#ce93d8", particula: "☠️", tremida: "shake-v", flash: "flash-purple" },
  ground:   { cor: "#c8a858", particula: "💨", tremida: "shake-v", flash: "flash-orange" },
  flying:   { cor: "#80cbc4", particula: "🌀", tremida: "shake-v", flash: "flash-blue"  },
  steel:    { cor: "#90a4ae", particula: "⚙️", tremida: "shake-h", flash: "flash-white" },
  rock:     { cor: "#a1887f", particula: "🪨", tremida: "shake-h", flash: "flash-orange" },
  fairy:    { cor: "#f48fb1", particula: "✨", tremida: "shake-v", flash: "flash-purple" },
  bug:      { cor: "#aed581", particula: "🐛", tremida: "shake-h", flash: "flash-green"  },
};

// ── ESTADO GLOBAL ─────────────────────────────────────────
let meuId           = null;   // socket ID do jogador local
let todasCriaturas  = [];     // lista de criaturas disponíveis no draft
let equipeSelecionada = [];   // IDs das criaturas escolhidas no draft
let estadoBatalha   = {};     // estado atual da batalha recebido do servidor
let acaoTravada     = false;  // impede interação enquanto aguarda resultado do turno

// ── UTILITÁRIOS ───────────────────────────────────────────
// Atalho para document.getElementById
const $ = id => document.getElementById(id);

// Exibe uma tela específica, escondendo as demais
function exibirTela(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  $("screen-" + id).classList.add("active");
}

// Exibe uma notificação temporária no topo da tela
function exibirToast(msg, ms = 3000) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), ms);
}

// Retorna cor sólida da barra de HP baseada na porcentagem (para uso inline)
function corHP(pct) {
  if (pct > 0.5)  return "#50e050"; // verde
  if (pct > 0.25) return "#f8e020"; // amarelo
  return "#f82828";                  // vermelho
}

// Retorna gradiente CSS da barra de HP baseado na porcentagem
function gradienteHP(pct) {
  if (pct > 0.5)  return "linear-gradient(180deg,var(--hp-green1),var(--hp-green2))";
  if (pct > 0.25) return "linear-gradient(180deg,var(--hp-yellow1),var(--hp-yellow2))";
  return "linear-gradient(180deg,var(--hp-red1),var(--hp-red2))";
}

// Retorna sigla do status para exibir no HUD (ex: "QUE" para queimadura)
function siglaStatus(s) {
  return { burn:"QUE", poison:"VEN", paralyze:"PAR", sleep:"SOM",
           freeze:"GEL", leech:"DRE", curse:"MAL", confuse:"CON" }[s]
         || (s || "").toUpperCase().slice(0, 3);
}

// Retorna a cor hex associada ao status
function corStatus(s) {
  return { burn:"#f86030", poison:"#d858a8", paralyze:"#f8c818",
           sleep:"#4898f8", freeze:"#98d8d8", leech:"#38c038",
           curse:"#7858c8", confuse:"#f8c818" }[s] || "#888";
}

// Retorna a descrição legível do efeito de um movimento
function descricaoEfeito(movimento) {
  if (!movimento.effect) return "";
  const nomes = {
    burn:"Queimadura", poison:"Veneno", paralyze:"Paralisia", sleep:"Sono",
    freeze:"Congelamento", leech:"Leech Seed", flinch:"Recuo", drain:"Drenar HP",
    heal:"Cura", cure:"Cura Status", confuse:"Confusão",
    priority:"Prioridade", weaken:"Enfraquecer", curse:"Maldição"
  };
  const nome = nomes[movimento.effect.type] || movimento.effect.type;
  const pct  = movimento.effect.chance < 1 ? ` ${Math.round(movimento.effect.chance * 100)}%` : "";
  return nome + pct;
}

// ── HELPERS DE SPRITE ─────────────────────────────────────
// Converte o ID numérico do Pokémon para o slug usado pelo Showdown
function slugPokemon(pokeId) {
  const mapa = { 6:"charizard", 9:"blastoise", 3:"venusaur", 25:"pikachu",
                 94:"gengar", 448:"lucario", 150:"mewtwo", 133:"eevee" };
  return mapa[pokeId] || String(pokeId);
}

// Injeta o <img> do sprite animado no elemento alvo
// isBack = true exibe o sprite de costas (perspectiva do jogador)
function definirSprite(elId, criatura, isDeCostas = false) {
  const el = $(elId);
  if (!criatura) { el.innerHTML = "❓"; return; }
  const slug = slugPokemon(criatura.pokeId);
  const url  = isDeCostas ? GIF_COSTAS(slug) : GIF_FRENTE(slug);
  el.innerHTML = `<img src="${url}" alt="${criatura.name}"
    onerror="this.parentElement.textContent='${criatura.emoji}'"
    style="image-rendering:pixelated;width:100%;height:100%;object-fit:contain;">`;
}

// ── ANIMAÇÕES DE COMBATE ──────────────────────────────────
// Executa a sequência de animação de ataque: avanço → partícula → tremida no alvo
function animarAtaque(elAtacante, elAlvo, tipoMovimento, aoImpactar) {
  const cfg = ANIM_POR_TIPO[tipoMovimento] || ANIM_POR_TIPO.normal;

  // Atacante avança em direção ao oponente
  elAtacante.classList.add("lunge");

  // Após o avanço: exibe partícula e aplica flash + tremida no alvo
  setTimeout(() => {
    elAtacante.classList.remove("lunge");
    gerarParticula(cfg.particula, elAlvo);
    elAlvo.classList.add(cfg.tremida, cfg.flash);
    aoImpactar && aoImpactar();
    // Remove as classes de animação após terminar
    setTimeout(() => elAlvo.classList.remove(cfg.tremida, cfg.flash), 800);
  }, 500);
}

// Animação de cura: partícula brilhante + pulso verde
function animarCura(elAlvo) {
  gerarParticula("✨", elAlvo);
  elAlvo.classList.add("pulse-green");
  setTimeout(() => elAlvo.classList.remove("pulse-green"), 700);
}

// Animação de desmaio: sprite desce e desaparece
function animarDesmaio(elSprite) {
  elSprite.classList.add("faint-anim");
}

// Cria e anima uma partícula flutuante sobre o elemento alvo
function gerarParticula(caractere, elAncora) {
  const rect = elAncora.getBoundingClientRect();
  const p    = document.createElement("div");
  p.className   = "battle-particle";
  p.textContent = caractere;
  p.style.left  = (rect.left + rect.width  / 2) + "px";
  p.style.top   = (rect.top  + rect.height / 2) + "px";
  document.body.appendChild(p);
  setTimeout(() => p.remove(), 900);
}

// ── LOBBY ─────────────────────────────────────────────────
// Cria uma nova sala ao clicar no botão
$("btn-create").addEventListener("click", () => {
  const nome = $("input-name").value.trim().toUpperCase() || "TREINADOR";
  socket.emit("create_room", { name: nome });
});

// Entra em uma sala existente usando o código
$("btn-join").addEventListener("click", () => {
  const nome   = $("input-name").value.trim().toUpperCase() || "TREINADOR";
  const codigo = $("input-code").value.trim().toUpperCase();
  if (!codigo) return exibirToast("INFORME O CÓDIGO!");
  socket.emit("join_room", { code: codigo, name: nome });
});

// Força letras maiúsculas no campo de código
$("input-code").addEventListener("input", e => { e.target.value = e.target.value.toUpperCase(); });

// ── DRAFT (SELEÇÃO DE EQUIPE) ─────────────────────────────
// Renderiza os cards de criaturas disponíveis para seleção
function renderizarDraft(criaturas) {
  todasCriaturas = criaturas;
  const grade = $("creatures-grid");
  grade.innerHTML = "";

  criaturas.forEach(c => {
    const card = document.createElement("div");
    card.className  = "creature-card";
    card.dataset.id = c.id;
    const slug = slugPokemon(c.pokeId);

    card.innerHTML = `
      <span class="check-mark">✔</span>
      <div class="draft-sprite-wrap">
        <img src="${GIF_FRENTE(slug)}" alt="${c.name}"
          onerror="this.parentElement.textContent='${c.emoji}'"
          style="image-rendering:pixelated;width:72px;height:72px;object-fit:contain;">
      </div>
      <div class="c-name">${c.name.toUpperCase()}</div>
      <span class="type-chip type-${c.type}">${c.type.toUpperCase()}</span>
      <div class="c-hp">HP ${c.hp} · Lv.${c.level}</div>
      <div class="moves-mini">
        ${c.moves.map(m => `<div class="move-row">
          <span>${m.name}</span>
          <span class="move-pow">${m.power > 0 ? "💥" + m.power : "—"}</span>
        </div>`).join("")}
      </div>`;

    card.addEventListener("click", () => alternarCriatura(c.id));
    grade.appendChild(card);
  });
}

// Adiciona ou remove uma criatura da equipe selecionada
function alternarCriatura(id) {
  if (equipeSelecionada.includes(id)) {
    equipeSelecionada = equipeSelecionada.filter(x => x !== id);
  } else {
    if (equipeSelecionada.length >= 3) { exibirToast("JÁ ESCOLHEU 3!"); return; }
    equipeSelecionada.push(id);
  }
  atualizarFaixaEquipe();
  // Marca visualmente os cards selecionados
  document.querySelectorAll(".creature-card").forEach(card =>
    card.classList.toggle("selected", equipeSelecionada.includes(card.dataset.id))
  );
}

// Atualiza os 3 slots de preview da equipe e o botão de confirmar
function atualizarFaixaEquipe() {
  for (let i = 0; i < 3; i++) {
    const slot = $("slot-" + i);
    const c    = todasCriaturas.find(x => x.id === equipeSelecionada[i]);
    if (c) {
      const slug = slugPokemon(c.pokeId);
      slot.innerHTML = `<img src="${GIF_FRENTE(slug)}" alt="${c.name}"
        onerror="this.textContent='${c.emoji}'"
        style="image-rendering:pixelated;width:28px;height:28px;object-fit:contain;">`;
      slot.classList.add("filled");
    } else {
      slot.innerHTML = "?";
      slot.classList.remove("filled");
    }
  }
  $("btn-confirm-team").disabled = equipeSelecionada.length !== 3;
}

// Envia a equipe escolhida ao servidor
$("btn-confirm-team").addEventListener("click", () => {
  if (equipeSelecionada.length !== 3) return;
  socket.emit("choose_team", { team: equipeSelecionada });
  $("btn-confirm-team").disabled    = true;
  $("btn-confirm-team").textContent = "...";
  // Desativa cliques nos cards após confirmação
  document.querySelectorAll(".creature-card").forEach(c => c.style.pointerEvents = "none");
});

// ── HUD E SPRITES DA BATALHA ──────────────────────────────
// Retorna a criatura atualmente em campo de um jogador
function criaturaAtiva(estadoJogador) {
  return estadoJogador.team[estadoJogador.activeIndex];
}

// Atualiza toda a interface visual da batalha com base no estado recebido do servidor
function aplicarEstadoNoHUD(estado) {
  const idInimigo = Object.keys(estado).find(id => id !== meuId);
  if (!meuId || !idInimigo) return;

  const eu      = estado[meuId];
  const inimigo = estado[idInimigo];
  const minhaC  = criaturaAtiva(eu);
  const inimigoC = criaturaAtiva(inimigo);

  // Atualiza sprites apenas quando a criatura em campo muda
  const elJogador = $("sprite-player");
  const elInimigo = $("sprite-enemy");

  if (elJogador.dataset.pokeId !== String(minhaC?.pokeId)) {
    elJogador.dataset.pokeId = minhaC?.pokeId;
    definirSprite("sprite-player", minhaC, true);   // sprite de costas para o jogador
  }
  if (elInimigo.dataset.pokeId !== String(inimigoC?.pokeId)) {
    elInimigo.dataset.pokeId = inimigoC?.pokeId;
    definirSprite("sprite-enemy", inimigoC, false); // sprite de frente para o inimigo
  }

  // Aplica efeito visual de desmaio nos sprites se HP = 0
  elJogador.classList.toggle("sprite-fainted", minhaC?.currentHp <= 0);
  elInimigo.classList.toggle("sprite-fainted", inimigoC?.currentHp <= 0);

  // Atualiza o HUD do jogador
  $("my-hud-name").textContent  = (minhaC?.name  || "???").toUpperCase();
  $("my-hud-level").textContent = "Lv." + (minhaC?.level ?? "?");
  const pctMeu = minhaC ? Math.max(0, minhaC.currentHp / minhaC.hp) : 0;
  $("my-hp-fill").style.width      = (pctMeu * 100) + "%";
  $("my-hp-fill").style.background = gradienteHP(pctMeu);
  $("my-hp-numbers").textContent   = (minhaC?.currentHp ?? "?") + "/" + (minhaC?.hp ?? "?");
  renderizarPontoStatus("my-hud-name", minhaC);

  // Atualiza o HUD do inimigo
  $("enemy-hud-name").textContent  = (inimigoC?.name  || "???").toUpperCase();
  $("enemy-hud-level").textContent = "Lv." + (inimigoC?.level ?? "?");
  const pctInimigo = inimigoC ? Math.max(0, inimigoC.currentHp / inimigoC.hp) : 0;
  $("enemy-hp-fill").style.width      = (pctInimigo * 100) + "%";
  $("enemy-hp-fill").style.background = gradienteHP(pctInimigo);
  renderizarPontoStatus("enemy-hud-name", inimigoC);
}

// Exibe (ou remove) o indicador de status ao lado do nome no HUD
function renderizarPontoStatus(idNome, criatura) {
  const antigo = $(idNome + "-status");
  if (antigo) antigo.remove();
  if (!criatura?.status) return;

  const ponto = document.createElement("span");
  ponto.id              = idNome + "-status";
  ponto.className       = "status-dot";
  ponto.textContent     = siglaStatus(criatura.status);
  ponto.style.background  = corStatus(criatura.status) + "33";
  ponto.style.color       = corStatus(criatura.status);
  ponto.style.borderColor = corStatus(criatura.status);
  $(idNome).after(ponto);
}

// ── CAIXA DE TEXTO ────────────────────────────────────────
// Atualiza o texto da caixa de diálogo de batalha
function definirTextoCaixa(html, cor) {
  const el     = $("textbox-msg");
  el.innerHTML = html;
  el.style.color = cor || "var(--ui-black)";
}

// Reseta a interface para o início de um novo turno
function resetarInterfaceTurno(estado) {
  estadoBatalha = estado;
  acaoTravada   = false;
  aplicarEstadoNoHUD(estado);
  const minhaC = criaturaAtiva(estado[meuId]);
  definirTextoCaixa("O que fará<br>" + (minhaC?.name || "???").toUpperCase() + "?");
  $("textbox-waiting").style.display = "none";
  fecharOverlay("moves-overlay");
  fecharOverlay("pokemon-overlay");
}

// ── OVERLAY DE MOVIMENTOS ─────────────────────────────────
// Renderiza os botões de ataque da criatura ativa
function renderizarMovimentos(estadoJogador) {
  const minhaC = criaturaAtiva(estadoJogador);
  const painel = $("moves-right-panel");
  painel.innerHTML = "";

  if (!minhaC || minhaC.currentHp <= 0) {
    painel.innerHTML = '<div style="font-size:7px;color:#888;grid-column:1/-1;text-align:center;padding:8px;">FORA DE COMBATE</div>';
    return;
  }

  // Atualiza o painel de detalhes à esquerda ao passar o mouse sobre um movimento
  const exibirDetalhe = mov => {
    $("move-detail-name").textContent = mov.name.toUpperCase();
    $("move-detail-type").innerHTML   = `<span class="type-chip type-${mov.type}" style="display:inline-block;margin-top:4px;">${mov.type.toUpperCase()}</span>`;
    $("move-detail-pow").textContent  = "POW: " + (mov.power > 0 ? mov.power : "—");
    $("move-detail-eff").textContent  = descricaoEfeito(mov) ? "EFEITO: " + descricaoEfeito(mov) : "";
  };

  // Exibe detalhes do primeiro movimento por padrão
  if (minhaC.moves[0]) exibirDetalhe(minhaC.moves[0]);

  minhaC.moves.forEach(mov => {
    const btn = document.createElement("button");
    btn.className = "move-pick-btn";
    btn.innerHTML = `${mov.name.toUpperCase()}<span class="btn-type-chip type-${mov.type}">${mov.type.toUpperCase()}</span>`;
    btn.addEventListener("mouseenter", () => exibirDetalhe(mov));
    btn.addEventListener("click", () => {
      acaoTravada = true; // trava a interface até o servidor responder
      socket.emit("choose_move", { moveId: mov.id });
      fecharOverlay("moves-overlay");
      definirTextoCaixa("VOCÊ ESCOLHEU<br>" + mov.name.toUpperCase() + "!");
      $("textbox-waiting").style.display = "block";
    });
    painel.appendChild(btn);
  });
}

// ── OVERLAY DE TROCA DE POKÉMON ───────────────────────────
// Renderiza a lista de pokémons do jogador para troca
function renderizarMenuPokemon(estadoJogador) {
  const painel = $("pokemon-right-panel");
  painel.innerHTML = "";

  estadoJogador.team.forEach((criatura, i) => {
    const eAtivo  = i === estadoJogador.activeIndex;
    const desmaiou = criatura.currentHp <= 0;
    const pct     = Math.max(0, criatura.currentHp / criatura.hp);
    const slug    = slugPokemon(criatura.pokeId);

    const btn = document.createElement("button");
    btn.className = "pokemon-switch-btn"
      + (eAtivo    ? " active-pokemon"  : "")
      + (desmaiou  ? " fainted-pokemon" : "");
    btn.disabled = eAtivo || desmaiou;

    btn.innerHTML = `
      <span class="pk-emoji">
        <img src="${GIF_FRENTE(slug)}" alt="${criatura.name}"
          onerror="this.parentElement.textContent='${criatura.emoji}'"
          style="image-rendering:pixelated;width:32px;height:32px;object-fit:contain;">
      </span>
      <span class="pk-name">${criatura.name.toUpperCase()}${eAtivo ? " ◄" : ""}</span>
      <div class="pk-hp-bar">
        <div class="pk-hp-fill" style="width:${(pct * 100).toFixed(1)}%;background:${corHP(pct)};"></div>
      </div>
      <span class="pk-hp-num">${criatura.currentHp}/${criatura.hp}</span>`;

    if (!eAtivo && !desmaiou) {
      btn.addEventListener("click", () => {
        acaoTravada = true;
        socket.emit("switch_pokemon", { toIndex: i });
        fecharOverlay("pokemon-overlay");
        definirTextoCaixa("TROCOU PARA<br>" + criatura.name.toUpperCase() + "!");
        $("textbox-waiting").style.display = "block";
      });
    }
    painel.appendChild(btn);
  });
}

// ── OVERLAYS ──────────────────────────────────────────────
// Abre um overlay (painel flutuante) se a ação não estiver travada
function abrirOverlay(id) { if (acaoTravada) return; $(id).classList.add("open"); }

// Fecha um overlay
function fecharOverlay(id) { $(id).classList.remove("open"); }

// Botão LUTA: abre o menu de movimentos
$("btn-fight").addEventListener("click", () => {
  fecharOverlay("pokemon-overlay");
  renderizarMovimentos(estadoBatalha[meuId]);
  abrirOverlay("moves-overlay");
});
$("close-moves-btn").addEventListener("click", () => fecharOverlay("moves-overlay"));

// Botão POKÉMON: abre o menu de troca
$("btn-pokemon").addEventListener("click", () => {
  fecharOverlay("moves-overlay");
  renderizarMenuPokemon(estadoBatalha[meuId]);
  abrirOverlay("pokemon-overlay");
});
$("close-pokemon-btn").addEventListener("click", () => fecharOverlay("pokemon-overlay"));

// Botões da tela de fim de batalha
$("btn-rematch").addEventListener("click", () => socket.emit("request_rematch"));
$("btn-menu").addEventListener("click",    () => location.reload());

// ── REPRODUÇÃO DO LOG DE COMBATE ──────────────────────────
// Processa uma entrada do log e aciona as animações e atualizações de HUD correspondentes
function reproduzirEntradaLog(entrada, estado, estadoAnterior) {
  const idInimigo = Object.keys(estado).find(id => id !== meuId);
  const elJogador = $("sprite-player");
  const elInimigo = $("sprite-enemy");

  // Mapa de cores por tipo de mensagem
  const corPorTipo = {
    damage:"#c82020", heal:"#18a818", effect:"#886828", status:"#886828",
    switch:"#1858c0", end:"#c82020",  info:"#484848",
    confuse:"#c82020", wake:"#18a818", miss:"#888870", cure:"#18a818"
  };

  definirTextoCaixa(entrada.text, corPorTipo[entrada.type] || "var(--ui-black)");
  $("textbox-waiting").style.display = "none";

  if (entrada.type === "damage" || entrada.type === "confuse") {
    // Descobre quem atacou verificando se o log começa com o nome da minha criatura
    const meuNome      = estadoAnterior?.[meuId] ? criaturaAtiva(estadoAnterior[meuId])?.name : null;
    const euAtaquei    = meuNome && entrada.text.startsWith(meuNome);

    // Tenta identificar o tipo do movimento pelo nome no texto do log
    let tipoMovimento = "normal";
    const todosMovimentos = [
      ...(criaturaAtiva(estado[meuId])?.moves  || []),
      ...(criaturaAtiva(estado[idInimigo])?.moves || [])
    ];
    todosMovimentos.forEach(m => {
      if (entrada.text.includes(m.name)) tipoMovimento = m.type;
    });

    // Anima o sprite correto como atacante e aplica dano no alvo
    if (euAtaquei) {
      animarAtaque(elJogador, elInimigo, tipoMovimento, () => aplicarEstadoNoHUD(estado));
    } else {
      animarAtaque(elInimigo, elJogador, tipoMovimento, () => aplicarEstadoNoHUD(estado));
    }
  } else if (entrada.type === "heal" || entrada.type === "cure" || entrada.type === "wake") {
    // Animação de cura sempre sobre o sprite do jogador local
    animarCura(elJogador);
    aplicarEstadoNoHUD(estado);
  } else {
    // Para troca, status, efeito e demais: apenas atualiza o HUD
    aplicarEstadoNoHUD(estado);
  }

  // Verifica se alguma criatura desmaiou e aciona a animação de queda
  if (criaturaAtiva(estado[meuId])?.currentHp    <= 0) animarDesmaio(elJogador);
  if (criaturaAtiva(estado[idInimigo])?.currentHp <= 0) animarDesmaio(elInimigo);
}

// ── EVENTOS DO SOCKET ─────────────────────────────────────
// Sala criada com sucesso: armazena ID e exibe tela de espera
socket.on("room_created", ({ code, playerId }) => {
  meuId = playerId;
  $("display-code").textContent = code;
  exibirTela("waiting");
});

// Outro jogador entrou na sala
socket.on("room_joined", ({ playerId, players }) => {
  if (!meuId) meuId = playerId;
  const outro = players.find(p => p.id !== meuId);
  if (outro) exibirToast(outro.name + " ENTROU!", 2000);
});

// Fase de draft iniciada: renderiza as criaturas disponíveis
socket.on("phase_draft", ({ creatures }) => {
  equipeSelecionada = [];
  acaoTravada       = false;
  renderizarDraft(creatures);
  exibirTela("draft");
  atualizarFaixaEquipe();
  $("btn-confirm-team").disabled    = true;
  $("btn-confirm-team").textContent = "OK";
  document.querySelectorAll(".creature-card").forEach(c => c.style.pointerEvents = "auto");
  $("ready-status").textContent = "";
});

// Oponente confirmou a equipe
socket.on("player_ready", ({ playerId, name }) => {
  if (playerId !== meuId) $("ready-status").textContent = name + " PRONTO!";
});

// Batalha iniciada: reseta sprites e exibe tela de batalha
socket.on("phase_battle", ({ state }) => {
  // Limpa o dataset para forçar recarga dos sprites
  $("sprite-player").dataset.pokeId = "";
  $("sprite-enemy").dataset.pokeId  = "";
  resetarInterfaceTurno(state);
  exibirTela("battle");
});

// Servidor informa quem ainda não escolheu a ação do turno
socket.on("waiting_for", ({ waiting }) => {
  if (waiting.length > 0) $("textbox-waiting").style.display = "block";
});

// Resultado do turno: reproduz o log de combate sequencialmente
socket.on("turn_result", ({ logs, state }) => {
  // Salva snapshot do estado anterior para identificar o atacante nas animações
  const estadoAnterior = JSON.parse(JSON.stringify(estadoBatalha));

  // Se não houver logs, apenas reseta o turno
  if (logs.length === 0) { resetarInterfaceTurno(state); return; }

  let atraso = 0;
  logs.forEach((entrada, i) => {
    const eUltimo = i === logs.length - 1;
    setTimeout(() => {
      reproduzirEntradaLog(entrada, state, estadoAnterior);
      // Após o último log, aguarda um momento e reinicia a interface do turno
      if (eUltimo) setTimeout(() => resetarInterfaceTurno(state), 1400);
    }, atraso);
    atraso += 1800; // intervalo entre cada mensagem do log
  });
});

// Batalha encerrada: exibe tela de resultado
socket.on("battle_ended", ({ winner, winnerName, draw }) => {
  const euVenci = winner === meuId;
  setTimeout(() => {
    $("end-trophy").textContent   = draw ? "🤝" : (euVenci ? "🏆" : "💀");
    $("end-title").textContent    = draw ? "EMPATE!" : (euVenci ? "VOCÊ VENCEU!" : "VOCÊ PERDEU!");
    $("end-subtitle").textContent = draw ? "Ninguém sobreviveu!" : winnerName + " venceu!";
    exibirTela("end");
  }, 1200);
});

// Oponente desconectou: notifica e recarrega após alguns segundos
socket.on("player_disconnected", ({ name }) => {
  exibirToast((name || "OPONENTE") + " DESCONECTOU!", 4000);
  setTimeout(() => location.reload(), 3500);
});

// Erros do servidor: exibe como toast
socket.on("error", ({ message }) => exibirToast("❌ " + message.toUpperCase()));
