/* ============================================================
   PCS3616 — Sistemas de Programação
   Navegação compartilhada + blocos retráteis + simulador da MVN
   ============================================================ */

const MODULOS = [
  { file:'modulo-01.html', num:'01', title:'A máquina de Von Neumann',  prova:'P1' },
  { file:'modulo-02.html', num:'02', title:'Linguagem simbólica absoluta', prova:'P1' },
  { file:'modulo-03.html', num:'03', title:'Simulação e máquinas virtuais', prova:'P1' },
  { file:'modulo-04.html', num:'04', title:'Montadores I e II',         prova:'P1' },
  { file:'modulo-05.html', num:'05', title:'Relocáveis e modularidade', prova:'P1' },
  { file:'modulo-06.html', num:'06', title:'Macros e Montadores IV',    prova:'P2' },
  { file:'modulo-07.html', num:'07', title:'Alto nível e compiladores', prova:'P2' },
  { file:'modulo-08.html', num:'08', title:'Sistemas operacionais',     prova:'P2' }
];

const EXTRAS = [
  { file:'ep.html',         num:'EP', title:'O EP — semanas 11 a 14' },
  { file:'referencia.html', num:'R',  title:'Referência rápida'      }
];

(function buildSidebar(){
  const host = document.getElementById('sidebarNav');
  if(!host) return;
  const here = location.pathname.split('/').pop() || 'index.html';

  const item = (m) => {
    const active = m.file === here;
    const tag  = active ? 'span' : 'a';
    const href = active ? '' : ` href="${m.file}"`;
    const prova = m.prova ? ` <span class="side-prova">${m.prova}</span>` : '';
    return `<${tag} class="side-item${active ? ' active' : ''}"${href}>
      <span class="side-num">${m.num}</span>
      <span class="side-title">${m.title}${prova}</span>
    </${tag}>`;
  };

  host.innerHTML =
    `<div class="side-group">
       <div class="side-label">Os 8 módulos</div>
       ${MODULOS.map(item).join('')}
     </div>
     <div class="side-group">
       <div class="side-label">Material</div>
       ${EXTRAS.map(item).join('')}
     </div>`;
})();

/* ---------- menu: recolhível no desktop, gaveta no celular ---------- */
(function menu(){
  const btn = document.getElementById('menuToggle');
  if(!btn) return;
  const KEY     = 'pcs3616-nav';
  const celular = window.matchMedia('(max-width: 900px)');
  const lateral = document.querySelector('.sidebar');
  const html    = document.documentElement;
  const corpo   = document.body;

  function fecha(){
    html.classList.remove('nav-open');
    corpo.classList.remove('nav-open');
    btn.setAttribute('aria-expanded', 'false');
  }

  /* botão de fechar, só visível no celular */
  if(lateral && !lateral.querySelector('.side-close')){
    const x = document.createElement('button');
    x.className = 'side-close';
    x.type = 'button';
    x.setAttribute('aria-label', 'Fechar menu');
    x.innerHTML = '&times;';
    x.addEventListener('click', fecha);
    lateral.prepend(x);
  }

  /* a preferência guardada vale só no desktop; no celular a gaveta
     começa sempre fechada, que é o estado natural da página */
  if(localStorage.getItem(KEY) === 'off') corpo.classList.add('nav-collapsed');

  btn.addEventListener('click', () => {
    if(celular.matches){
      const aberto = !corpo.classList.contains('nav-open');
      html.classList.toggle('nav-open', aberto);
      corpo.classList.toggle('nav-open', aberto);
      btn.setAttribute('aria-expanded', String(aberto));
      return;
    }
    const off = corpo.classList.toggle('nav-collapsed');
    btn.setAttribute('aria-expanded', String(!off));
    localStorage.setItem(KEY, off ? 'off' : 'on');
  });

  /* fecha ao tocar no véu, ao escolher um item da lista ou com Esc */
  document.addEventListener('click', (e) => {
    if(!corpo.classList.contains('nav-open')) return;
    if(e.target.closest('#menuToggle')) return;
    if(e.target.closest('.sidebar') && !e.target.closest('a')) return;
    fecha();
  });
  document.addEventListener('keydown', (e) => { if(e.key === 'Escape') fecha(); });
  celular.addEventListener('change', fecha);
})();

/* ---------- blocos retráteis ---------- */
function ligaToggles(){
  document.querySelectorAll('.demo-btn, .sol-btn').forEach(btn => {
    if(btn.dataset.wired) return;
    const alvo = btn.nextElementSibling;
    if(!alvo || !alvo.classList.contains('proof-block')) return;
    btn.dataset.wired = '1';
    const aberto  = btn.dataset.open   || 'Ocultar ↑';
    const fechado = btn.dataset.closed || btn.textContent.trim();
    btn.addEventListener('click', () => {
      const on = alvo.classList.toggle('open');
      btn.classList.toggle('open', on);
      btn.textContent = on ? aberto : fechado;
    });
  });
}
ligaToggles();

/* ---------- abrir tudo / fechar tudo ---------- */
document.querySelectorAll('[data-expand-all]').forEach(btn => {
  btn.addEventListener('click', () => {
    const escopo   = document.querySelector(btn.dataset.expandAll) || document;
    const fechados = escopo.querySelectorAll('.proof-block:not(.open)');
    const alvo     = fechados.length ? fechados : escopo.querySelectorAll('.proof-block.open');
    const abrir    = fechados.length > 0;
    alvo.forEach(bl => {
      const b = bl.previousElementSibling;
      if(b && (b.classList.contains('sol-btn') || b.classList.contains('demo-btn'))) b.click();
    });
    btn.textContent = abrir ? 'Fechar tudo' : 'Abrir tudo';
  });
});

/* ============================================================
   SIMULADOR DA MVN
   Memória endereçada a byte; instrução de 16 bits = 4 bits de
   código de operação + 12 bits de endereço, ocupando 2 bytes.
   ============================================================ */

const MVN_OPS = {
  0x0:['JP','desvia sempre para'],
  0x1:['JZ','desvia se AC = 0 para'],
  0x2:['JN','desvia se AC < 0 para'],
  0x3:['LV','carrega o valor imediato'],
  0x4:['+' ,'soma ao AC o conteúdo de'],
  0x5:['-' ,'subtrai do AC o conteúdo de'],
  0x6:['*' ,'multiplica o AC pelo conteúdo de'],
  0x7:['/' ,'divide o AC pelo conteúdo de'],
  0x8:['LD','carrega no AC o conteúdo de'],
  0x9:['MM','grava o AC em'],
  0xA:['SC','chama a sub-rotina em'],
  0xB:['RS','retorna da sub-rotina'],
  0xC:['HM','para a máquina em'],
  0xD:['GD','lê um dado do dispositivo'],
  0xE:['PD','escreve o AC no dispositivo'],
  0xF:['OS','chama o sistema operacional']
};

/* programa-exemplo: soma uma tabela até encontrar o zero.
   Sem registrador de índice, o laço anda pela tabela modificando
   a própria instrução LD — o clássico código automodificante. */
const MVN_DEMO = [
  [0x000, 0x3000, 'LV /000',  'zera o acumulador'],
  [0x002, 0x901A, 'MM SOMA',  'SOMA := 0'],
  [0x004, 0x801E, 'LD DADO',  'esta instrução vai ser reescrita a cada volta'],
  [0x006, 0x1014, 'JZ FIM',   'zero é a sentinela: acabou a tabela'],
  [0x008, 0x401A, '+ SOMA',   'acumula'],
  [0x00A, 0x901A, 'MM SOMA',  'guarda de volta'],
  [0x00C, 0x8004, 'LD LACO',  'carrega a PRÓPRIA instrução do laço'],
  [0x00E, 0x401C, '+ DOIS',   'soma 2 ao campo de endereço dela'],
  [0x010, 0x9004, 'MM LACO',  'reescreve o laço: agora aponta para o próximo dado'],
  [0x012, 0x0004, 'JP LACO',  'volta'],
  [0x014, 0x801A, 'LD SOMA',  'fim: recupera o total'],
  [0x016, 0xE000, 'PD /000',  'imprime'],
  [0x018, 0xC000, 'HM /000',  'para'],
  [0x01A, 0x0000, 'SOMA K /0000', 'variável'],
  [0x01C, 0x0002, 'DOIS K /0002', 'constante 2'],
  [0x01E, 0x0003, 'DADO K /0003', 'tabela: 3'],
  [0x020, 0x0005, '     K /0005', 'tabela: 5'],
  [0x022, 0x0007, '     K /0007', 'tabela: 7'],
  [0x024, 0x0000, '     K /0000', 'sentinela']
];

(function mvnSim(){
  const grid = document.getElementById('mvnMem');
  if(!grid) return;

  const CELLS = 48;                       // 48 palavras = endereços /000 a /05E
  const elPC  = document.getElementById('mvnPC');
  const elAC  = document.getElementById('mvnAC');
  const elIR  = document.getElementById('mvnIR');
  const elCT  = document.getElementById('mvnCT');
  const elOut = document.getElementById('mvnOut');
  const elSay = document.getElementById('mvnSay');

  let mem = new Uint16Array(CELLS);       // indexada por endereço/2
  let pc = 0, ac = 0, passos = 0, parada = false, timer = null, saida = [];

  const hex = (v, n) => v.toString(16).toUpperCase().padStart(n, '0');

  function reset(){
    clearInterval(timer); timer = null;
    mem = new Uint16Array(CELLS);
    MVN_DEMO.forEach(([end, val]) => { mem[end >> 1] = val; });
    pc = 0; ac = 0; passos = 0; parada = false; saida = [];
    desenha(null);
    elSay.innerHTML = 'Programa carregado em <b>/000</b>. O ciclo é sempre o mesmo: busca a instrução apontada pelo CI, soma 2 ao CI, decodifica e executa.';
  }

  function desenha(tocado){
    let html = '';
    for(let i = 0; i < CELLS; i++){
      const end  = i * 2;
      const vivo = mem[i] !== 0 || (end <= 0x024);
      let cls = vivo ? 'used' : '';
      if(end === pc && !parada) cls = 'pc';
      else if(tocado === end)   cls = 'touch';
      html += `<i class="${cls}" title="/${hex(end,3)}">${hex(mem[i],4)}</i>`;
    }
    grid.innerHTML = html;
    elPC.textContent = '/' + hex(pc, 3);
    elAC.textContent = '/' + hex(ac & 0xFFFF, 4);
    elCT.textContent = passos;
    const instr = mem[pc >> 1];
    const op = MVN_OPS[(instr >> 12) & 0xF];
    elIR.textContent = parada ? '— parada —' : (op ? op[0] + ' /' + hex(instr & 0xFFF, 3) : '???');
    elOut.textContent = saida.length ? '> ' + saida.join('   ') : '> (sem saída ainda)';
  }

  function passo(){
    if(parada) return;
    const instr = mem[pc >> 1];
    const cod   = (instr >> 12) & 0xF;
    const end   = instr & 0xFFF;
    const nome  = MVN_OPS[cod] ? MVN_OPS[cod][0] : '??';
    const aqui  = pc;
    let tocado  = null;

    pc = (pc + 2) & 0xFFF;                // o CI avança ANTES de executar
    passos++;

    switch(cod){
      case 0x0: pc = end; break;
      case 0x1: if((ac & 0xFFFF) === 0) pc = end; break;
      case 0x2: if(ac & 0x8000)          pc = end; break;
      case 0x3: ac = end; break;
      case 0x4: ac = (ac + mem[end >> 1]) & 0xFFFF; tocado = end; break;
      case 0x5: ac = (ac - mem[end >> 1]) & 0xFFFF; tocado = end; break;
      case 0x6: ac = (ac * mem[end >> 1]) & 0xFFFF; tocado = end; break;
      case 0x7: ac = mem[end >> 1] ? Math.floor(ac / mem[end >> 1]) & 0xFFFF : 0; tocado = end; break;
      case 0x8: ac = mem[end >> 1]; tocado = end; break;
      case 0x9: mem[end >> 1] = ac & 0xFFFF; tocado = end; break;
      case 0xE: saida.push('/' + hex(ac & 0xFFFF, 4) + ' (' + (ac & 0xFFFF) + ')'); break;
      case 0xC: parada = true; clearInterval(timer); timer = null; break;
      default: break;
    }

    const linha = MVN_DEMO.find(l => l[0] === aqui);
    const expl  = MVN_OPS[cod] ? MVN_OPS[cod][1] : 'código de operação inexistente';
    desenha(tocado);
    elSay.innerHTML = parada
      ? `<b>HM</b> — máquina parada depois de ${passos} instruções. A soma 3+5+7 saiu como <b>/000F</b>.`
      : `<b>/${hex(aqui,3)}: ${nome} /${hex(end,3)}</b> — ${expl} /${hex(end,3)}.` +
        (linha ? ` <span style="color:var(--ink-dimmer)">${linha[3]}</span>` : '');
  }

  document.getElementById('mvnStep').addEventListener('click', () => { if(!timer) passo(); });
  document.getElementById('mvnRun').addEventListener('click', function(){
    if(timer){ clearInterval(timer); timer = null; this.textContent = 'Rodar ▸'; return; }
    this.textContent = 'Pausar ❙❙';
    const btn = this;
    timer = setInterval(() => {
      passo();
      if(parada){ clearInterval(timer); timer = null; btn.textContent = 'Rodar ▸'; }
    }, 420);
  });
  document.getElementById('mvnReset').addEventListener('click', () => {
    const r = document.getElementById('mvnRun');
    if(r) r.textContent = 'Rodar ▸';
    reset();
  });

  reset();
})();
