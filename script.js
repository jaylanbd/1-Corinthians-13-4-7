let currentPage = 1;

function goTo(num) {
  const prev = document.querySelector(".page.active");
  if (prev) prev.classList.remove("active");
  const next = document.getElementById("page-" + num);
  if (!next) return;
  next.classList.add("active");
  currentPage = num;
  updateDots(num);
  next.scrollTop = 0;
}

function updateDots(page) {
  document.querySelectorAll(".dots").forEach(wrap => {
    wrap.querySelectorAll(".dot").forEach((dot, i) => {
      const n = i + 1;
      dot.className = "dot " + (n === Number(page) ? "active" : n < Number(page) ? "done" : "future");
    });
  });
}

function initParticles() {
  const container = document.getElementById("particles");
  if (!container) return;
  const colors = [
    "rgba(87,255,138,0.55)","rgba(80,200,120,0.45)",
    "rgba(40,160,80,0.4)","rgba(226,188,82,0.35)","rgba(180,240,180,0.45)"
  ];
  for (let i = 0; i < 22; i++) {
    const el = document.createElement("div");
    el.className = "particle";
    const size = Math.random() * 5 + 2;
    el.style.cssText =
      `left:${Math.random()*100}%;` +
      `width:${size}px;height:${size}px;` +
      `background:${colors[Math.floor(Math.random()*colors.length)]};` +
      `animation-duration:${12+Math.random()*20}s;` +
      `animation-delay:${Math.random()*18}s;` +
      (Math.random()>.6?"filter:blur(1px);":"");
    container.appendChild(el);
  }
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.add("open");
  document.body.style.overflow = "hidden";
}
function initModalCloseHandlers() {
  document.querySelectorAll(".modal-overlay").forEach(overlay => {
    overlay.addEventListener("click", e => {
      if (e.target === overlay) {
        overlay.classList.remove("open");
        document.body.style.overflow = "";
      }
    });
  });
  document.querySelectorAll(".modal-close-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const modal = btn.closest(".modal-overlay");
      if (modal) { modal.classList.remove("open"); document.body.style.overflow = ""; }
    });
  });
}

const chess = (() => {
  let board = [], selected = null, validMoves = [], solved = false;

  function initBoard() {
    board = Array.from({length:8},()=>Array(8).fill(null));
    board[7][2]="WK"; board[1][6]="WR"; board[4][4]="WQ";
    board[0][7]="BK"; board[1][5]="BP";
    selected=null; validMoves=[]; solved=false;
  }

  const isW = p => !!(p && p[0]==="W");
  const isB = p => !!(p && p[0]==="B");
  const inBounds = (r,c) => r>=0&&r<8&&c>=0&&c<8;

  function rawMoves(b, fr, fc) {
    const p=b[fr][fc]; if(!p) return [];
    const mv=[];
    function slide(dr,dc){
      let r=fr+dr,c=fc+dc;
      while(inBounds(r,c)){
        if(b[r][c]){ if((isB(b[r][c])&&isW(p))||(isW(b[r][c])&&isB(p)))mv.push([r,c]); break; }
        mv.push([r,c]); r+=dr; c+=dc;
      }
    }
    if(p==="WQ"||p==="BQ")[-1,0,1].forEach(dr=>[-1,0,1].forEach(dc=>{if(dr||dc)slide(dr,dc);}));
    else if(p==="WR"||p==="BR")[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dr,dc])=>slide(dr,dc));
    else if(p==="WK")[-1,0,1].forEach(dr=>[-1,0,1].forEach(dc=>{if(dr||dc){const[nr,nc]=[fr+dr,fc+dc];if(inBounds(nr,nc)&&!isW(b[nr][nc]))mv.push([nr,nc]);}}));
    else if(p==="BK")[-1,0,1].forEach(dr=>[-1,0,1].forEach(dc=>{if(dr||dc){const[nr,nc]=[fr+dr,fc+dc];if(inBounds(nr,nc)&&!isB(b[nr][nc]))mv.push([nr,nc]);}}));
    else if(p==="BP"){if(inBounds(fr+1,fc)&&!b[fr+1][fc])mv.push([fr+1,fc]);[-1,1].forEach(dc=>{if(inBounds(fr+1,fc+dc)&&isW(b[fr+1][fc+dc]))mv.push([fr+1,fc+dc]);});}
    else if(p==="WP"){if(inBounds(fr-1,fc)&&!b[fr-1][fc])mv.push([fr-1,fc]);[-1,1].forEach(dc=>{if(inBounds(fr-1,fc+dc)&&isB(b[fr-1][fc+dc]))mv.push([fr-1,fc+dc]);});}
    return mv;
  }

  function applyMove(b,fr,fc,tr,tc){const nb=b.map(r=>[...r]);nb[tr][tc]=nb[fr][fc];nb[fr][fc]=null;return nb;}
  function findPiece(b,code){for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(b[r][c]===code)return[r,c];return null;}

  function attackedByWhite(b,r,c){
    for(let fr=0;fr<8;fr++)for(let fc=0;fc<8;fc++){
      if(!isW(b[fr][fc]))continue;
      if(rawMoves(b,fr,fc).some(([mr,mc])=>mr===r&&mc===c))return true;
    }
    return false;
  }

  function blackInCheck(b){const p=findPiece(b,"BK");return p?attackedByWhite(b,p[0],p[1]):false;}

  function blackHasLegal(b){
    for(let fr=0;fr<8;fr++)for(let fc=0;fc<8;fc++){
      if(!isB(b[fr][fc]))continue;
      for(const[tr,tc]of rawMoves(b,fr,fc)){
        const nb=applyMove(b,fr,fc,tr,tc);
        const bk=findPiece(nb,"BK");
        if(bk&&!attackedByWhite(nb,bk[0],bk[1]))return true;
      }
    }
    return false;
  }

  function isCheckmate(b){return blackInCheck(b)&&!blackHasLegal(b);}
  function legalForWhite(fr,fc){if(!isW(board[fr][fc]))return[];return rawMoves(board,fr,fc);}

  const SVG = {
    WK:`<svg viewBox="0 0 45 45" style="width:80%;height:80%;filter:drop-shadow(0 1px 3px rgba(0,0,0,.9)) drop-shadow(0 0 5px rgba(87,255,138,.25))"><g fill="#fff" stroke="#1a3a20" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6" stroke-linejoin="miter"/><path d="M20 8h5" stroke-linejoin="miter"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5z"/><path d="M12.5 37c5.5 3.5 14.5 3.5 20 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V17s-5.5-4.5-6-10c-.5-5.5 3.5-9 6.5-7.5"/><path d="M12.5 30c5.5-3 14.5-3 20 0M12.5 33.5c5.5-3 14.5-3 20 0M12.5 37c5.5-3 14.5-3 20 0"/></g></svg>`,
    WQ:`<svg viewBox="0 0 45 45" style="width:80%;height:80%;filter:drop-shadow(0 1px 3px rgba(0,0,0,.9)) drop-shadow(0 0 5px rgba(87,255,138,.25))"><g fill="#fff" stroke="#1a3a20" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.75"/><circle cx="14" cy="9" r="2.75"/><circle cx="22.5" cy="8" r="2.75"/><circle cx="31" cy="9" r="2.75"/><circle cx="39" cy="12" r="2.75"/><path d="M9 26c8.5-8.5 15.5-8.5 27 0l2.5-12.5L31 25l-3.5-14.5-5 13.5-5-13.5L14 25 6.5 13.5z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5 1.5-18.5 1.5-27 0z"/><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c4-1.5 17-1.5 21 0"/></g></svg>`,
    WR:`<svg viewBox="0 0 45 45" style="width:80%;height:80%;filter:drop-shadow(0 1px 3px rgba(0,0,0,.9)) drop-shadow(0 0 5px rgba(87,255,138,.25))"><g fill="#fff" stroke="#1a3a20" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12.5 32l1.5-2.5h17l1.5 2.5h-20zM12 36v-4h21v4H12z"/><path d="M14 29.5v-13h17v13H14z"/><path d="M9 16.5h7v6H9v-6zM29 16.5h7v6h-7v-6z"/><path d="M9 12h7v4.5H9V12zM29 12h7v4.5h-7V12zM14 16.5h17"/></g></svg>`,
    BK:`<svg viewBox="0 0 45 45" style="width:80%;height:80%;filter:drop-shadow(0 1px 2px rgba(0,0,0,.5))"><g fill="#1a1a2e" stroke="#c8ffd8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6" stroke-linejoin="miter"/><path d="M20 8h5" stroke-linejoin="miter"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5z"/><path d="M12.5 37c5.5 3.5 14.5 3.5 20 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V17s-5.5-4.5-6-10c-.5-5.5 3.5-9 6.5-7.5"/><path d="M12.5 30c5.5-3 14.5-3 20 0M12.5 33.5c5.5-3 14.5-3 20 0M12.5 37c5.5-3 14.5-3 20 0"/></g></svg>`,
    BP:`<svg viewBox="0 0 45 45" style="width:80%;height:80%;filter:drop-shadow(0 1px 2px rgba(0,0,0,.5))"><g fill="#1a1a2e" stroke="#c8ffd8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03C15.41 27.09 11 31.58 11 39h23c0-7.42-4.41-11.91-7.41-12.97C28.06 24.84 29 23.03 29 21c0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"/></g></svg>`,
  };

  function renderBoard() {
    const grid = document.getElementById("board-grid");
    const ranks = document.getElementById("rank-labels");
    if (!grid) return;
    grid.innerHTML = "";
    if (ranks) {
      ranks.innerHTML = "";
      for (let r=0;r<8;r++){
        const d=document.createElement("div");
        d.className="rank-label"; d.textContent=String(8-r);
        ranks.appendChild(d);
      }
    }
    for (let r=0;r<8;r++) {
      for (let c=0;c<8;c++) {
        const sq = document.createElement("div");
        sq.className = "sq "+((r+c)%2===0?"light":"dark");
        if(selected&&selected[0]===r&&selected[1]===c)sq.classList.add("selected");
        if(validMoves.some(([mr,mc])=>mr===r&&mc===c))sq.classList.add(board[r][c]?"valid-cap":"valid-move");
        if(board[r][c]){const p=document.createElement("div");p.className="piece";p.innerHTML=SVG[board[r][c]]||"";sq.appendChild(p);}
        sq.dataset.r=String(r); sq.dataset.c=String(c);
        sq.addEventListener("click", handleSqClick);
        grid.appendChild(sq);
      }
    }
  }

  function handleSqClick(e) {
    if (solved) return;
    const sq = e.currentTarget;
    const r=+sq.dataset.r, c=+sq.dataset.c;
    const piece=board[r][c];
    if (selected) {
      const [fr,fc]=selected;
      if(validMoves.some(([mr,mc])=>mr===r&&mc===c)){
        const nb=applyMove(board,fr,fc,r,c);
        board=nb; selected=null; validMoves=[];
        renderBoard();
        if(isCheckmate(nb)){solved=true;openModal("chess-success-modal");}
        else if(blackInCheck(nb)){showChessMsg("Check, but the king escapes. Resetting…");setTimeout(()=>{initBoard();renderBoard();clearChessMsg();},1800);}
        else{showChessMsg("Not the winning move. Try again.");setTimeout(()=>{initBoard();renderBoard();clearChessMsg();},1600);}
        return;
      }
      if(piece&&isW(piece)){selected=[r,c];validMoves=legalForWhite(r,c);renderBoard();return;}
      selected=null;validMoves=[];renderBoard();return;
    }
    if(piece&&isW(piece)){selected=[r,c];validMoves=legalForWhite(r,c);renderBoard();}
  }

  function showChessMsg(msg){const el=document.getElementById("chess-msg");if(el){el.innerHTML=msg;el.style.display="block";}}
  function clearChessMsg(){const el=document.getElementById("chess-msg");if(el)el.style.display="none";}
  return {init:()=>{initBoard();renderBoard();}};
})();

const FLOWERS = {
  larkspur: {
    name: "Larkspur", tag: "Delphinium",
    symbolism: "Strong bonds · Positivity · Heartfelt affection",
    isBirth: true, birthLabel: "July Birth Flower",
    desc: `I added this flower because of you.

When I found out that the larkspur is one of the birth flowers for July, the month you were born, I immediately thought of you. Since then, every time I come across one, it somehow brings you to mind.

People say larkspurs symbolize positivity, strong bonds, and an open heart. Maybe that's true, maybe it isn't. But honestly, that's not why it's here.

It's here because somewhere along the way, this flower became connected to you in my mind. It became one of those small, unexpected things that remind me of someone important. The kind of thing you see randomly and immediately think of a person without even trying.

I think that's what memories do. They quietly attach themselves to places, songs, dates, colors, and even flowers. And somehow, this flower became one of the things that reminds me of you.

Now, whenever I see a larkspur, I don't just see a flower. I think about you. I wonder how you're doing, what you're up to, and whether life has been treating you kindly.

I didn't add this flower because of what it symbolizes.

I added it because it reminds me of you.

And sometimes, that's reason enough.`
  },
  waterlily: {
    name: "Water Lily", tag: "Nymphaea",
    symbolism: "Purity · Peace · Resilience · Emotional depth",
    isBirth: true, birthLabel: "July Birth Flower",
    desc: `The water lily is also one of the birth flowers for July, your birth month. I didn't know that right away. I found out while I was looking into the larkspur and came across it listed alongside, and something about it immediately made sense to me.

Water lilies float on still water. They don't chase anything. They're just there calm on the surface, but rooted somewhere deep underneath that you can't really see. There's a kind of quiet strength in that.

I think that's a little like you. You don't make a lot of noise about the things you carry or the effort you put in. You just show up and do what needs to be done. And even when things get heavy, there's a steadiness about you that I've always noticed.

That's why this flower is here. Not only because it shares your birth month, but because when I read about what it represents peace, resilience, quiet depth I thought of you right away.

It felt like it already belonged to you before I even decided to include it.`
  },
  bougainvillea: {
    name: "Bougainvillea", tag: "Philippine National Flower",
    symbolism: "Passion · Resilience · Beauty · Vitality",
    isBirth: false, birthLabel: "",
    desc: `I added the bougainvillea because it's a Philippine flower.

It grows everywhere here on walls, along roads, in front of houses. It's one of those things you stop noticing after a while, just because it's always been there. But when you actually stop and look at it, it's striking. Vivid and unapologetic.

I was thinking about which flowers to include, and I kept coming back to this one. Not because of what it means symbolically, but because of what I wanted it to say.

Wherever life takes you next wherever you end up after Finland, after Europe, after all of it you will always be welcome here. The Philippines isn't going anywhere. And neither is the warmth of the people here who are glad you exist.

That's what I wanted this flower to carry. No grand speech. Just that.

You're welcome here.`
  }
};

function initFlowers() {
  document.querySelectorAll(".flower-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.flower;
      const f = FLOWERS[id];
      if (!f) return;
      document.getElementById("flower-modal-title").textContent = f.name;
      document.getElementById("flower-modal-symbolism").textContent = f.symbolism;
      document.getElementById("flower-modal-desc").textContent = f.desc;
      const br = document.getElementById("flower-modal-birth");
      if (f.isBirth) {
        br.style.display = "flex";
        br.querySelector("span").textContent = f.birthLabel;
      } else {
        br.style.display = "none";
      }
      openModal("flower-modal");
    });
  });
}

function initCards() {
  document.querySelectorAll(".card[data-card-title]").forEach(card => {
    card.addEventListener("click", () => {
      document.getElementById("card-modal-title").textContent = card.dataset.cardTitle || "";
      document.getElementById("card-modal-body").textContent  = card.dataset.cardBody  || "";
      openModal("card-modal");
    });
  });
}

const QUOTES = [
  {q:"The secret of getting ahead is getting started.", a:"Mark Twain"},
  {q:"It does not matter how slowly you go as long as you do not stop.", a:"Confucius"},
  {q:"Success is not final, failure is not fatal: it is the courage to continue that counts.", a:"Winston Churchill"},
  {q:"The only way to do great work is to love what you do.", a:"Steve Jobs"},
  {q:"In the middle of every difficulty lies opportunity.", a:"Albert Einstein"},
  {q:"Believe you can and you're halfway there.", a:"Theodore Roosevelt"},
  {q:"The future belongs to those who believe in the beauty of their dreams.", a:"Eleanor Roosevelt"},
  {q:"Whether you think you can or you think you can't, you're right.", a:"Henry Ford"},
  {q:"I have not failed. I've just found 10,000 ways that won't work.", a:"Thomas Edison"},
  {q:"The best time to plant a tree was 20 years ago. The second best time is now.", a:"Chinese Proverb"},
  {q:"The only impossible journey is the one you never begin.", a:"Tony Robbins"},
  {q:"In three words I can sum up everything I've learned about life: it goes on.", a:"Robert Frost"},
  {q:"The journey of a thousand miles begins with one step.", a:"Lao Tzu"},
  {q:"What lies behind us and what lies before us are tiny matters compared to what lies within us.", a:"Ralph Waldo Emerson"},
  {q:"You are never too old to set another goal or dream a new dream.", a:"C.S. Lewis"},
  {q:"Discipline is the bridge between goals and accomplishment.", a:"Jim Rohn"},
  {q:"Your hardest times often lead to the greatest moments of your life.", a:"Roy T. Bennett"},
  {q:"Push yourself, because no one else is going to do it for you.", a:"Anonymous"},
  {q:"Faith is taking the first step even when you can't see the whole staircase.", a:"Martin Luther King Jr."},
  {q:"Start where you are. Use what you have. Do what you can.", a:"Arthur Ashe"},
  {q:"You don't have to be great to start, but you have to start to be great.", a:"Zig Ziglar"},
  {q:"Hardships often prepare ordinary people for an extraordinary destiny.", a:"C.S. Lewis"},
  {q:"Creativity is intelligence having fun.", a:"Albert Einstein"},
  {q:"The man who moves a mountain begins by carrying away small stones.", a:"Confucius"},
  {q:"Keep your face always toward the sunshine, and shadows will fall behind you.", a:"Walt Whitman"},
  {q:"Out of difficulties grow miracles.", a:"Jean de la Bruyère"},
  {q:"Do not wait; the time will never be just right.", a:"Napoleon Hill"},
  {q:"Motivation is what gets you started. Habit is what keeps you going.", a:"Jim Ryun"},
  {q:"Fall seven times, stand up eight.", a:"Japanese Proverb"},
  {q:"Strength does not come from physical capacity. It comes from an indomitable will.", a:"Mahatma Gandhi"},
  {q:"The only limit to our realization of tomorrow is our doubts of today.", a:"Franklin D. Roosevelt"},
  {q:"It always seems impossible until it's done.", a:"Nelson Mandela"},
  {q:"Dream big and dare to fail.", a:"Norman Vaughan"},
  {q:"The difference between ordinary and extraordinary is that little extra.", a:"Jimmy Johnson"},
  {q:"Act as if what you do makes a difference. It does.", a:"William James"},
];

let usedQI = [];
function getRandomQuote() {
  if (usedQI.length >= QUOTES.length) usedQI = [];
  let idx;
  do { idx = Math.floor(Math.random() * QUOTES.length); } while (usedQI.includes(idx));
  usedQI.push(idx);
  return QUOTES[idx];
}

async function fetchAndShowQuote() {
  const ql = document.getElementById("quote-modal-loading");
  const qb = document.getElementById("quote-modal-body");
  const qt = document.getElementById("quote-modal-text");
  const qa = document.getElementById("quote-modal-author");
  if (!qt || !qa) return;
  if (ql) ql.style.display = "flex";
  if (qb) qb.style.display = "none";
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch(
      "https://api.quotable.io/random?maxLength=120&tags=inspirational|motivational|success|perseverance",
      { signal: ctrl.signal }
    );
    clearTimeout(timer);
    if (!res.ok) throw new Error();
    const d = await res.json();
    qt.textContent = `"${d.content}"`;
    qa.textContent = `— ${d.author}`;
  } catch {
    const pick = getRandomQuote();
    qt.textContent = `"${pick.q}"`;
    qa.textContent = `— ${pick.a}`;
  }
  if (ql) ql.style.display = "none";
  if (qb) qb.style.display = "flex";
}

function initMessages() {
  let opened = 0;
  document.querySelectorAll(".message-card").forEach(card => {
    card.addEventListener("click", () => {
      const t = card.dataset.msg;
      if (t === "birthday") openModal("birthday-modal");
      else if (t === "prayer") openModal("prayer-modal");
      else if (t === "quote") { openModal("quote-modal"); fetchAndShowQuote(); }
      opened++;
      if (opened >= 1) {
        const fb = document.getElementById("msg-final-btn");
        if (fb) fb.style.display = "flex";
      }
    });
  });
  document.getElementById("quote-modal-refresh")?.addEventListener("click", fetchAndShowQuote);
}

function launchConfetti() {
  const colors=["#6dffab","#80e8a0","#e2bc52","#a8f0c0","#40d870","#ffe080","#60c870","#d4af60","#90f4b0","#e8d060"];
  const burst = () => {
    for (let i=0;i<8;i++) {
      const el = document.createElement("div");
      el.className = "confetti-piece";
      const size=Math.random()*10+5, isRect=Math.random()>.5, dur=2.5+Math.random()*2, delay=Math.random()*.6;
      el.style.cssText=`left:${Math.random()*100}%;top:-20px;width:${isRect?size*2:size}px;height:${size}px;background:${colors[Math.floor(Math.random()*colors.length)]};border-radius:${Math.random()>.5?"50%":"2px"};animation-duration:${dur}s;animation-delay:${delay}s;`;
      document.body.appendChild(el);
      setTimeout(()=>el.remove(),(dur+delay)*1000+300);
    }
  };
  for (let i=0;i<6;i++) setTimeout(burst,i*200);
  let count=0;
  const iv=setInterval(()=>{if(count++<50)burst();else clearInterval(iv);},350);
}

function initHint() {
  const btn = document.getElementById("hint-btn");
  const txt = document.getElementById("hint-text");
  if (!btn || !txt) return;
  btn.addEventListener("click", () => { txt.style.display="block"; btn.style.display="none"; });
}

function initBirthday() {
  initParticles();
  chess.init();
  initFlowers();
  initCards();
  initMessages();
  initHint();
  initModalCloseHandlers();

  goTo("loading");
  setTimeout(() => goTo(1), 2000);

  document.getElementById("btn-begin")?.addEventListener("click", () => goTo(2));
  document.getElementById("btn-flowers")?.addEventListener("click", () => goTo(4));
  document.getElementById("btn-cards")?.addEventListener("click", () => goTo(5));
  document.getElementById("btn-messages")?.addEventListener("click", () => { goTo(6); launchConfetti(); });
  document.getElementById("chess-modal-continue")?.addEventListener("click", () => {
    document.getElementById("chess-success-modal")?.classList.remove("open");
    document.body.style.overflow = "";
    goTo(3);
  });
}

document.addEventListener("DOMContentLoaded", initBirthday);