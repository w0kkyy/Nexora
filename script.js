  // =====================================================================
  // ОГЛАВЛЕНИЕ JS (искать по этим меткам через Ctrl+F):
  // - ЛОГИКА ПОЛНОЭКРАННОГО РЕЖИМА          — открытие/закрытие модалок
  // - ЛОГИКА ИГРЫ 1/2/3                     — мини-игры (CS2 Quiz, Clicker, UFC)
  // - ЛОГИКА ИГРЫ 4/5                       — Змейка, Черепашья нора
  // - ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК                  — switchTab и связанная навигация
  // - АВТО-ОТКРЫТИЕ ВКЛАДКИ ПО ССЫЛКЕ       — deep-link из Telegram-бота (?tab=...)
  // - УМНЫЙ ПОИСК                           — поиск по платформе
  // - ПОДПИСКА (Premium/Lite)               — покупка и статус подписки
  // - ВХОД ЧЕРЕЗ TELEGRAM + МУЛЬТИАККАУНТЫ  — авторизация и мультиаккаунты
  // - TELEGRAM MINI APP                     — интеграция с Mini App API
  // - остальное: модалки постов/профиля/друзей/видео/гостевой книги,
  //   рендер лент (посты, видео, фото), донаты, жалобы и модерация
  // === ФУНКЦИЯ ДЛЯ УВЕДОМЛЕНИЙ ===
  // =====================================================================
  const ADMIN_EMAILS = ["discoragen@gmail.com", "leznevnikita8@gmail.com"];

  let searchQuery = '';
  // Чёрный список хранится как массив объектов {id, name, avatarUrl}.
  // Поддерживаем обратную совместимость со старым форматом (массив строк-имён).
  let blockedUsers = (JSON.parse(localStorage.getItem('discoragen_blacklist') || '[]')).map(entry =>
    (typeof entry === 'string') ? { id: '', name: entry, avatarUrl: '' } : entry
  );
  // Есть ли пользователь с таким именем в чёрном списке
  // Проверить, есть ли пользователь с таким именем в чёрном списке
  function isBlockedName(name) {
    return blockedUsers.some(b => b.name === name);
  }
  // Сохранить чёрный список заблокированных пользователей в localStorage
  function saveBlockedUsers() {
    localStorage.setItem('discoragen_blacklist', JSON.stringify(blockedUsers));
  }
  
  let newPostFileBase64 = null;
  let newPostAccessMode = 'pub';
  let newPostIsExternalLink = false;

  let currentFeedType = 'all';
  let currentFeedSort = 'best';
  let currentFeedTime = 'today';
  // Доп. фильтры ленты: по хэштегу (клик на #тег) и по тексту («Все результаты» из поиска)
  let currentFeedHashtag = '';
  let currentFeedHashtagLabel = '';
  let currentFeedQuery = '';

  // Запоминаем последнюю активную вкладку сайта, чтобы кнопка "Назад"
  // на странице профиля могла вернуть пользователя туда, откуда он пришёл.
  let lastActiveTab = 'main';

  /* ЛОГИКА ИГРЫ 1: CS2 QUIZ */
  const cs2Questions = [
    { q: "Какое основное оружие спецназа по умолчанию на закупке?", options: ["AK-47", "M4A4 / M4A1-S", "Galil AR", "Famas"], correct: 1 },
    { q: "Сколько раундов нужно выиграть в обычном соревновательном матче CS2 для победы?", options: ["13 раундов", "16 раундов", "9 раундов", "10 раундов"], correct: 0 },
    { q: "Как называется классическая карта с бомбсайтами A и B в пустыне?", options: ["Inferno", "Mirage", "Dust II", "Nuke"], correct: 2 }
  ];
  let currentQuizIdx = 0;
  let quizScore = 0;

  // Открыть модалку квиза CS2
  function openCs2QuizModal() {
    currentQuizIdx = 0;
    quizScore = 0;
    document.getElementById('cs2QuizModal').classList.add('show');
    renderQuizQuestion();
  }
  // Закрыть модалку квиза CS2
  function closeCs2QuizModal() {
    document.getElementById('cs2QuizModal').classList.remove('show');
  }
  // Отрисовать текущий вопрос квиза
  function renderQuizQuestion() {
    const container = document.getElementById('quizContent');
    if (currentQuizIdx >= cs2Questions.length) {
      container.innerHTML = `
        <div style="text-align:center; padding: 20px;">
          <h3 style="font-family:'Space Grotesk',sans-serif; margin-bottom: 10px; font-size: 20px;">Викторина завершена!</h3>
          <p style="color:var(--muted); margin-bottom: 16px;">Ваш результат: <strong>${quizScore} из ${cs2Questions.length}</strong></p>
          <button class="gb-send-btn" onclick="openCs2QuizModal()" style="width:100%;">Сыграть еще раз</button>
        </div>
      `;
      return;
    }
    const qObj = cs2Questions[currentQuizIdx];
    let html = `<div style="font-weight:700; font-size: 15px; margin-bottom: 12px; color: var(--text);">Вопрос ${currentQuizIdx + 1} из ${cs2Questions.length}:<br>${qObj.q}</div>`;
    qObj.options.forEach((opt, idx) => {
      html += `<button class="game-btn-option" onclick="answerCs2Quiz(${idx})">${opt}</button>`;
    });
    container.innerHTML = html;
  }
  // Обработать ответ пользователя на вопрос квиза
  function answerCs2Quiz(idx) {
    if (idx === cs2Questions[currentQuizIdx].correct) {
      quizScore++;
      showToast('Правильно!');
    } else {
      showToast('Неправильно!', 'error');
    }
    currentQuizIdx++;
    renderQuizQuestion();
  }

  /* ЛОГИКА ИГРЫ 2: CYBER CLICKER */
  let cyberScore = parseInt(localStorage.getItem('cyber_score') || '0');
  let cyberPower = parseInt(localStorage.getItem('cyber_power') || '1');
  let cyberAuto = parseInt(localStorage.getItem('cyber_auto') || '0');

  // Открыть модалку кликера Cyber Clicker
  function openCyberClickerModal() {
    document.getElementById('cyberClickerModal').classList.add('show');
    updateClickerUI();
  }
  // Закрыть модалку кликера, сохранив прогресс
  function closeCyberClickerModal() {
    document.getElementById('cyberClickerModal').classList.remove('show');
  }
  // Обработать клик игрока в кликере (+очки)
  function handleCyberClick() {
    cyberScore += cyberPower;
    saveClickerData();
    updateClickerUI();
  }
  // Купить улучшение в кликере
  function buyClickerUpgrade(type) {
    if (type === 'power') {
      let cost = 30 * cyberPower;
      if (cyberScore >= cost) {
        cyberScore -= cost;
        cyberPower++;
        showToast('Сила клика увеличена!');
      } else {
        showToast('Недостаточно очков!', 'error');
      }
    } else if (type === 'auto') {
      let cost = 50 * (cyberAuto + 1);
      if (cyberScore >= cost) {
        cyberScore -= cost;
        cyberAuto++;
        showToast('Auto-Clicker куплен!');
      } else {
        showToast('Недостаточно очков!', 'error');
      }
    }
    saveClickerData();
    updateClickerUI();
  }
  // Сохранить прогресс кликера в localStorage
  function saveClickerData() {
    localStorage.setItem('cyber_score', cyberScore);
    localStorage.setItem('cyber_power', cyberPower);
    localStorage.setItem('cyber_auto', cyberAuto);
  }
  // Обновить счётчики и кнопки в интерфейсе кликера
  function updateClickerUI() {
    const scoreEl = document.getElementById('clickerScore');
    if (scoreEl) scoreEl.textContent = cyberScore + ' очков';
    const autoBtn = document.getElementById('upgradeAutoBtn');
    if (autoBtn) autoBtn.textContent = `Купить Auto-Clicker (+1/сек) — ${50 * (cyberAuto + 1)} очков`;
    const powerBtn = document.getElementById('upgradePowerBtn');
    if (powerBtn) powerBtn.textContent = `Сила клика (+1 за клик) — ${30 * cyberPower} очков`;
  }
  setInterval(() => {
    if (cyberAuto > 0) {
      cyberScore += cyberAuto;
      saveClickerData();
      updateClickerUI();
    }
  }, 1000);

  /* ЛОГИКА ИГРЫ 3: UFC FIGHTER SIMULATOR */
  let ufcPower = parseInt(localStorage.getItem('ufc_power') || '12');
  let ufcStamina = parseInt(localStorage.getItem('ufc_stamina') || '12');
  let ufcWins = parseInt(localStorage.getItem('ufc_wins') || '0');

  // Открыть модалку симулятора UFC-бойца
  function openUfcSimulatorModal() {
    document.getElementById('ufcSimulatorModal').classList.add('show');
    updateUfcUI();
  }
  // Закрыть модалку симулятора UFC-бойца
  function closeUfcSimulatorModal() {
    document.getElementById('ufcSimulatorModal').classList.remove('show');
  }
  // Прокачать характеристику бойца за очки
  function trainUfcStat(stat) {
    if (stat === 'power') {
      ufcPower += 2;
      showToast('Сила бойца выросла!');
    } else {
      ufcStamina += 2;
      showToast('Выносливость бойца выросла!');
    }
    localStorage.setItem('ufc_power', ufcPower);
    localStorage.setItem('ufc_stamina', ufcStamina);
    updateUfcUI();
  }
  // Запустить бой в симуляторе UFC
  function startUfcFight() {
    const logEl = document.getElementById('ufcFightLog');
    let enemyPower = 15 + Math.floor(Math.random() * 10);
    let myTotal = ufcPower + ufcStamina;
    if (myTotal >= enemyPower) {
      ufcWins++;
      localStorage.setItem('ufc_wins', ufcWins);
      logEl.innerHTML = `<strong style="color: #10b981;">Победа нокаутом!</strong> Соперник повержен в октагоне.`;
      showToast('Победа в бою!');
    } else {
      logEl.innerHTML = `<strong style="color: var(--danger);">Поражение!</strong> Соперник оказался сильнее. Прокачай характеристики!`;
      showToast('Вы проиграли бой', 'error');
    }
    updateUfcUI();
  }
  // Обновить интерфейс симулятора (характеристики, кнопки)
  function updateUfcUI() {
    document.getElementById('ufcPower').textContent = ufcPower;
    document.getElementById('ufcStamina').textContent = ufcStamina;
    document.getElementById('ufcWins').textContent = ufcWins;
  }


  /* ЛОГИКА ИГРЫ 4: SNAKE (ЗМЕЙКА) */
  const SNAKE_N = 18;               // поле 18x18 клеток
  let snakeBody = [], snakeDir = {x: 1, y: 0}, snakeNextDir = {x: 1, y: 0};
  let snakeFood = {x: 0, y: 0}, snakeScore = 0, snakeTimer = null;
  let snakeAlive = false, snakePaused = false;
  let snakeBest = parseInt(localStorage.getItem('snake_best') || '0');

  // Открыть модалку змейки и начать игру
  function openSnakeModal() {
    document.getElementById('snakeModal').classList.add('show');
    startSnake();
  }
  // Закрыть модалку змейки и остановить игру
  function closeSnakeModal() {
    document.getElementById('snakeModal').classList.remove('show');
    clearInterval(snakeTimer);
    snakeTimer = null;
    snakeAlive = false;
  }
  // Новая игра
  function startSnake() {
    const mid = Math.floor(SNAKE_N / 2);
    snakeBody = [{x: mid, y: mid}, {x: mid - 1, y: mid}, {x: mid - 2, y: mid}];
    snakeDir = {x: 1, y: 0};
    snakeNextDir = {x: 1, y: 0};
    snakeScore = 0;
    snakeAlive = true;
    snakePaused = false;
    snakePlaceFood();
    clearInterval(snakeTimer);
    snakeTimer = setInterval(snakeStep, 120);
    snakeUpdateUI();
    snakeDraw();
  }
  // Поставить еду в случайную свободную клетку
  function snakePlaceFood() {
    const free = [];
    for (let x = 0; x < SNAKE_N; x++) {
      for (let y = 0; y < SNAKE_N; y++) {
        if (!snakeBody.some(p => p.x === x && p.y === y)) free.push({x, y});
      }
    }
    snakeFood = free.length ? free[Math.floor(Math.random() * free.length)] : {x: -1, y: -1};
  }
  // Повернуть змейку (нельзя разворачиваться на 180°)
  function snakeTurn(dx, dy) {
    if (!snakeAlive) return;
    if (dx === -snakeDir.x && dy === -snakeDir.y) return;
    snakeNextDir = {x: dx, y: dy};
  }
  // Один шаг игры
  function snakeStep() {
    if (!snakeAlive || snakePaused) return;
    snakeDir = snakeNextDir;
    const head = {x: snakeBody[0].x + snakeDir.x, y: snakeBody[0].y + snakeDir.y};
    const eats = head.x === snakeFood.x && head.y === snakeFood.y;
    // хвост освободит клетку, если змейка не съела еду
    const check = eats ? snakeBody : snakeBody.slice(0, -1);
    if (head.x < 0 || head.y < 0 || head.x >= SNAKE_N || head.y >= SNAKE_N ||
        check.some(p => p.x === head.x && p.y === head.y)) {
      snakeGameOver();
      return;
    }
    snakeBody.unshift(head);
    if (eats) {
      snakeScore++;
      if (snakeScore > snakeBest) {
        snakeBest = snakeScore;
        localStorage.setItem('snake_best', snakeBest);
      }
      snakePlaceFood();
    } else {
      snakeBody.pop();
    }
    snakeUpdateUI();
    snakeDraw();
  }
  // Конец игры
  function snakeGameOver() {
    snakeAlive = false;
    clearInterval(snakeTimer);
    snakeTimer = null;
    showToast('Игра окончена. Счёт: ' + snakeScore, 'error');
    snakeDraw();
  }
  // Обновить счёт и рекорд
  function snakeUpdateUI() {
    const a = document.getElementById('snakeScore');
    const b = document.getElementById('snakeBest');
    if (a) a.textContent = snakeScore;
    if (b) b.textContent = snakeBest;
  }
  // Отрисовать поле
  function snakeDraw() {
    const cv = document.getElementById('snakeCanvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const cs = cv.width / SNAKE_N;
    const accent = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#3b82f6';
    ctx.clearRect(0, 0, cv.width, cv.height);
    // еда
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc((snakeFood.x + 0.5) * cs, (snakeFood.y + 0.5) * cs, cs * 0.35, 0, Math.PI * 2);
    ctx.fill();
    // змейка
    snakeBody.forEach((p, i) => {
      ctx.fillStyle = i === 0 ? '#10b981' : accent;
      ctx.fillRect(p.x * cs + 1, p.y * cs + 1, cs - 2, cs - 2);
    });
    if (!snakeAlive && snakeBody.length) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#fff';
      ctx.font = '700 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Игра окончена', cv.width / 2, cv.height / 2 - 6);
      ctx.font = '14px sans-serif';
      ctx.fillText('Нажми «Новая игра»', cv.width / 2, cv.height / 2 + 18);
    }
  }
  // Управление с клавиатуры (только пока открыта модалка змейки)
  document.addEventListener('keydown', function (e) {
    const m = document.getElementById('snakeModal');
    if (!m || !m.classList.contains('show')) return;
    const k = e.key.toLowerCase();
    const map = {
      arrowup: [0, -1], w: [0, -1], 'ц': [0, -1],
      arrowdown: [0, 1], s: [0, 1], 'ы': [0, 1],
      arrowleft: [-1, 0], a: [-1, 0], 'ф': [-1, 0],
      arrowright: [1, 0], d: [1, 0], 'в': [1, 0]
    };
    if (map[k]) { e.preventDefault(); snakeTurn(map[k][0], map[k][1]); }
    else if (k === ' ') { e.preventDefault(); if (snakeAlive) snakePaused = !snakePaused; }
    else if (k === 'escape') { closeSnakeModal(); }
  });
  // Свайпы на телефоне
  (function () {
    let sx = 0, sy = 0;
    const cv = document.getElementById('snakeCanvas');
    if (!cv) return;
    cv.addEventListener('touchstart', function (e) {
      sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    }, {passive: true});
    cv.addEventListener('touchend', function (e) {
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
      if (Math.abs(dx) > Math.abs(dy)) snakeTurn(dx > 0 ? 1 : -1, 0);
      else snakeTurn(0, dy > 0 ? 1 : -1);
    }, {passive: true});
  })();

  /* ЛОГИКА ИГРЫ 5: ЧЕРЕПАШЬЯ НОРА (копать вниз, силы, прокачка в домике) */
  (function () {
    const $ = id => document.getElementById(id);
    const W = 60, H = 170, T = 16, VW = 30, VH = 20, SK = 5, HX = 18, GX = 24, KEY = 'dig_save_v1';
    const LN = ['Земля', 'Песок', 'Камень'];
    const BASE = ['#6b3a35', '#cdbf6a', '#56525e'], DOT = ['#a56a4e', '#b9ab55', '#85828f'], TUN = ['#3d2420', '#9b8f3c', '#2f2c35'];
    const lay = d => d < 50 ? 0 : d < 100 ? 1 : 2;
    let S, G, O = {q: 1, cb: 0, vol: 0.5}, raf = 0, dtm = 0, music = 0;
    const isOpen = () => $('digModal').classList.contains('show');
    const popOpen = () => !$('dgPop').hidden;
    // ---- новая игра / сохранение
    function fresh() {
      S = {x: 30, y: SK - 1, f: 1, st: 50, max: 50, pow: 1, gold: 0, gem: 0, dug: 0, best: 0, t: {}};
      G = [];
      for (let y = 0; y < H; y++) {
        const r = [];
        for (let x = 0; x < W; x++) {
          if (y < SK) { r.push(0); continue; }
          const q = Math.random(), d = y - SK; let v = 1;
          if (q < 0.04) v = 2; else if (q < 0.07) v = 3;
          else if (d > 15 && q < 0.085) v = 4; else if (d > 40 && q < 0.09) v = 6;
          r.push(v);
        }
        G.push(r);
      }
    }
    function save() { try { localStorage.setItem(KEY, JSON.stringify({S: S, O: O, G: G.map(r => r.join(''))})); } catch (e) {} }
    function load(j) {
      const o = JSON.parse(j);
      if (!o.G || o.G.length !== H || !o.S) throw new Error('bad');
      S = o.S; O = Object.assign(O, o.O); G = o.G.map(s => s.split('').map(Number));
    }
    try { const raw = localStorage.getItem(KEY); raw ? load(raw) : fresh(); } catch (e) { fresh(); }
    // ---- звук
    let ac;
    function beep(f, d, type) {
      if (!O.vol) return;
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type || 'square'; o.frequency.value = f; g.gain.value = 0.07 * O.vol;
        o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + (d || 0.06));
      } catch (e) {}
    }
    const NOTES = [262, 330, 392, 330, 294, 349, 440, 349];
    let mi = 0, mTimer = null;
    function setMusic(on) {
      music = on; clearInterval(mTimer); mTimer = null;
      if (on) mTimer = setInterval(() => { beep(NOTES[mi++ % NOTES.length], 0.28, 'triangle'); }, 380);
    }
    // ---- всплывающие окна внутри игры
    function pop(t, h) { $('dgPt').textContent = t; $('dgPb').innerHTML = h; $('dgPop').hidden = false; }
    window.digClosePop = function () { $('dgPop').hidden = true; };
    function tip(k, t, h) { if (S.t[k]) return; S.t[k] = 1; pop(t, '<p>' + h + '</p>'); }
    // ---- правила
    const cost = L => Math.max(1, Math.round([1, 1, 2][L] / (1 + (S.pow - 1) * 0.5)));
    const depth = () => Math.max(0, S.y - SK + 1);
    const light = () => Math.max(8, 50 - Math.floor(depth() / 3));
    function flash(n) {
      const e = $('dgDl'); e.textContent = (n > 0 ? '+' : '') + n; e.className = n > 0 ? 'p' : 'n';
      clearTimeout(dtm); dtm = setTimeout(() => { e.textContent = ''; }, 800);
    }
    function hud() {
      const d = depth();
      $('dgL').textContent = d ? LN[lay(d)] : 'Воздух';
      $('dgDp').textContent = d; $('dgS').textContent = light(); $('dgP').textContent = S.pow;
      $('dgBv').textContent = S.st + ' / ' + S.max;
      const p = S.st / S.max, f = $('dgF');
      f.style.width = p * 100 + '%'; f.style.background = p > 0.6 ? '#1fa84a' : p > 0.3 ? '#8a9a1c' : '#d2691a';
      $('dgRes').innerHTML = '<div class="dg-r"><i style="color:#ffe9b0">✦</i>' + S.gold + '</div>' +
        (S.gem ? '<div class="dg-r"><i style="color:#a66bff">✦</i>' + S.gem + '</div>' : '');
      $('dgUp').classList.toggle('need', S.y >= SK && S.st < 1);
    }
    window.digMove = function (dx, dy) {
      if (!isOpen() || popOpen()) return;
      const nx = S.x + dx, ny = S.y + dy;
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) return;
      if (dx) S.f = dx;
      const v = G[ny][nx];
      if (v !== 0 && v !== 5) {
        const c = cost(lay(ny - SK + 1));
        if (S.st < c) {
          $('dgMsg').textContent = 'Силы закончились.'; beep(110, 0.15);
          tip('low', 'Силы на нуле', 'Нажми «На поверхность» или клавишу B: черепаха поднимется наверх и отдохнёт.');
          hud(); return;
        }
        S.st -= c; S.dug++; G[ny][nx] = 5; flash(-c); beep(180 + Math.random() * 60);
        $('dgMsg').textContent = '';
        if (v === 2) { const g = Math.min(19, S.max - S.st); S.st += g; if (g) flash(g); beep(520, 0.12); tip('r', 'Зелёная клетка', 'Откопай такую, чтобы быстро вернуть силы. Ищи их, когда энергия на исходе.'); }
        if (v === 3) { S.gold++; beep(700, 0.1); }
        if (v === 4) { S.gem++; beep(880, 0.12); $('dgMsg').textContent = 'Найден кристалл!'; }
        if (v === 6) { S.gold += 3; S.gem++; beep(900, 0.2); $('dgMsg').textContent = 'Сундук! +3 золота и кристалл.'; }
        if (S.dug === 1) tip('s', 'Силы', 'Каждый удар по грунту тратит силы, чем глубже слой, тем дороже. Ходить по своим тоннелям бесплатно.');
      }
      S.x = nx; S.y = ny; S.best = Math.max(S.best, depth());
      if (S.y < SK) S.st = S.max;
      hud(); save();
      if (S.y === SK - 1 && S.x === HX) shop();
      else if (S.y === SK - 1 && S.x === GX) gramo();
    };
    window.digSurface = function () {
      if (!isOpen() || popOpen()) return;
      S.y = SK - 1; S.st = S.max; $('dgMsg').textContent = ''; beep(440, 0.15); hud(); save();
    };
    // ---- окна: домик, граммофон, статистика, справка, настройки
    function shop() {
      const pc = 5 * S.pow, mc = Math.max(1, (S.max - 40) / 10);
      pop('Домик наставника',
        '<p>Здесь можно улучшить черепаху за найденное под землёй.</p>' +
        '<button class="dg-btn" id="dgU1"' + (S.gold < pc ? ' disabled' : '') + '>Мощь +1 · ' + pc + ' золота</button>' +
        '<button class="dg-btn" id="dgU2"' + (S.gem < mc ? ' disabled' : '') + '>Макс. силы +10 · ' + mc + ' кристалл.</button>');
      $('dgU1').onclick = () => { if (S.gold >= pc) { S.gold -= pc; S.pow++; hud(); save(); shop(); } };
      $('dgU2').onclick = () => { if (S.gem >= mc) { S.gem -= mc; S.max += 10; S.st = S.max; hud(); save(); shop(); } };
    }
    function gramo() {
      pop('Старый граммофон', '<p>Пластинка ещё крутится. Включить мелодию?</p><button class="dg-btn" id="dgM">' + (music ? 'Выключить' : 'Включить') + '</button>');
      $('dgM').onclick = () => { setMusic(music ? 0 : 1); gramo(); };
    }
    window.digStats = function () {
      pop('Статистика', '<p>Золото: <b>' + S.gold + '</b> · Кристаллы: <b>' + S.gem + '</b></p><p>Выкопано клеток: <b>' + S.dug + '</b><br>Рекорд глубины: <b>' + S.best + '</b></p>');
    };
    window.digInfo = function () {
      pop('Как играть', '<p>Стрелки или WASD: идти и копать. На телефоне: кнопки под полем или касание рядом с черепахой.</p><p>Копание тратит силы. Силы кончились: кнопка «На поверхность» или клавиша B.</p><p>Золото и кристаллы тратятся в домике наставника на поверхности. Рядом стоит граммофон.</p>');
    };
    window.digSettings = function () {
      pop('Настройки',
        '<div class="lb">Громкость звуков</div><input type="range" id="dgV" min="0" max="100" value="' + O.vol * 100 + '">' +
        '<div class="lb">Качество графики</div><div class="dg-row"><button class="dg-btn' + (O.q ? '' : ' on') + '" id="dgQ0">Низкое</button><button class="dg-btn' + (O.q ? ' on' : '') + '" id="dgQ1">Высокое</button></div>' +
        '<div class="lb">Доступность</div><label style="font-size:13px;"><input type="checkbox" id="dgCb" ' + (O.cb ? 'checked' : '') + '> Режим для дальтоников</label>' +
        '<div class="lb">Сохранение</div><div class="dg-row"><button class="dg-btn" id="dgEx">Выгрузить</button><button class="dg-btn" id="dgIm">Загрузить</button><button class="dg-btn red" id="dgRm">Удалить</button></div><input type="file" id="dgFl" accept=".json" hidden>');
      $('dgV').oninput = e => { O.vol = e.target.value / 100; save(); };
      $('dgQ0').onclick = () => { O.q = 0; save(); digSettings(); };
      $('dgQ1').onclick = () => { O.q = 1; save(); digSettings(); };
      $('dgCb').onchange = e => { O.cb = e.target.checked ? 1 : 0; save(); };
      $('dgEx').onclick = () => {
        save(); const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([localStorage.getItem(KEY) || ''], {type: 'application/json'}));
        a.download = 'turtle-dig-save.json'; a.click();
      };
      $('dgIm').onclick = () => $('dgFl').click();
      $('dgFl').onchange = e => {
        const f = e.target.files[0]; if (!f) return;
        f.text().then(t => { try { load(t); save(); hud(); digClosePop(); } catch (x) { alert('Файл сохранения повреждён'); } });
      };
      $('dgRm').onclick = () => { if (confirm('Удалить весь прогресс в этой игре?')) { fresh(); save(); hud(); digClosePop(); } };
    };
    window.digFullscreen = function () {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if ($('dgBox').requestFullscreen) $('dgBox').requestFullscreen().catch(() => {});
    };
    // ---- открыть / закрыть
    function loop() { draw(); raf = requestAnimationFrame(loop); }
    window.openDigModal = function () {
      $('digModal').classList.add('show'); $('dgPop').hidden = true; hud();
      cancelAnimationFrame(raf); loop();
      tip('i', 'Копай вниз', 'Стрелки или WASD: идти и копать. Копание тратит силы, а на поверхности они восстанавливаются. Подробнее в справке (кнопка i).');
    };
    window.closeDigModal = function () {
      $('digModal').classList.remove('show'); cancelAnimationFrame(raf); setMusic(0);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
    // ---- рисование
    const plus = (c, x, y) => { c.fillRect(x, y + 1, 3, 1); c.fillRect(x + 1, y, 1, 3); };
    const hs = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
    function ore(c, px, py, col, x, y) {
      c.fillStyle = col; const h = (x * 7 + y * 13) % 3;
      c.fillRect(px + 3 + h, py + 3, 2, 2); c.fillRect(px + 9, py + 6 + h, 2, 2); c.fillRect(px + 5, py + 10, 2, 2); c.fillRect(px + 11, py + 3, 1, 1);
    }
    function camera() {
      return [Math.max(0, Math.min(W - VW, (S.x - VW / 2) | 0)), Math.max(0, Math.min(H - VH, (S.y - VH / 2) | 0))];
    }
    function draw() {
      const cv = $('dgCv'); if (!cv) return;
      const c = cv.getContext('2d'), cam = camera(), cx = cam[0], cy = cam[1], d0 = depth();
      const g = c.createLinearGradient(0, 0, 0, 320); g.addColorStop(0, '#6be3ff'); g.addColorStop(1, '#a8f0ff');
      c.fillStyle = g; c.fillRect(0, 0, 480, 320);
      if (cy < SK) {
        c.fillStyle = '#fff';
        [4, 12, 22, 34, 44, 52].forEach(x => { const px = (x - cx) * T, py = (1 - cy) * T; c.fillRect(px, py + 4, 28, 6); c.fillRect(px + 6, py, 14, 6); });
        const gy = (SK - 1 - cy) * T;
        let px = (HX - cx) * T;            // домик наставника
        c.fillStyle = '#ffe0a8'; c.fillRect(px - 6, gy + 2, 28, 14);
        c.fillStyle = '#8a4b3a'; c.fillRect(px - 10, gy - 2, 36, 5); c.fillStyle = '#9b5a47'; c.fillRect(px - 4, gy - 6, 24, 5);
        c.fillStyle = '#6b3a35'; c.fillRect(px + 4, gy + 8, 6, 8); c.fillRect(px + 14, gy + 6, 4, 4);
        px = (GX - cx) * T;                // граммофон
        c.fillStyle = '#6b4a2e'; c.fillRect(px + 1, gy + 11, 12, 5);
        c.fillStyle = '#ffc21a'; c.fillRect(px + 7, gy + 1, 6, 3); c.fillRect(px + 4, gy + 3, 4, 6); c.fillRect(px + 3, gy + 8, 3, 3);
      }
      for (let j = 0; j < VH; j++) for (let i = 0; i < VW; i++) {
        const x = cx + i, y = cy + j, v = G[y][x], px = i * T, py = j * T, L = lay(y - SK + 1);
        if (v === 0) continue;
        c.fillStyle = v === 5 ? TUN[L] : BASE[L]; c.fillRect(px, py, T, T);
        if (v !== 5 && O.q) {
          if (L === 1) {
            for (let k = 0; k < 4; k++) { const h = hs(x + k * 7, y + k * 3); c.fillStyle = (h & 1) ? '#d6c977' : '#bfb15c'; c.fillRect(px + ((h >> 1) & 15), py + ((h >> 5) & 15), 2, 1); }
          } else if ((x + y) % 2 === 0) { c.fillStyle = DOT[L]; c.fillRect(px + 7, py + 7, 2, 2); }
        }
        if (v === 2) { c.fillStyle = O.cb ? '#3b8cff' : '#18a84a'; plus(c, px + 3, py + 3); plus(c, px + 9, py + 9); }
        else if (v === 3) ore(c, px, py, '#fff0c0', x, y);
        else if (v === 4) ore(c, px, py, '#a66bff', x, y);
        else if (v === 6) { c.fillStyle = '#f5b32e'; c.fillRect(px + 2, py + 4, 12, 9); c.fillStyle = '#8a4b3a'; c.fillRect(px + 3, py + 5, 10, 4); c.fillStyle = '#000'; c.fillRect(px + 7, py + 7, 2, 2); }
        if (y === SK && v !== 5) {
          c.fillStyle = '#5da130'; c.fillRect(px, py, T, 4);
          if (O.q) { c.fillStyle = '#c5df6a'; c.fillRect(px, py - 1, T, 2); c.fillStyle = '#3e7a2a'; c.fillRect(px + (x * 5) % 12, py + 3, 2, 3); }
        }
      }
      const tx = (S.x - cx) * T, ty = (S.y - cy) * T;   // черепаха
      c.save(); c.translate(tx + (S.f < 0 ? T : 0), ty); c.scale(S.f < 0 ? -1 : 1, 1);
      c.fillStyle = '#a6d21a'; c.fillRect(2, 12, 3, 3); c.fillRect(9, 12, 3, 3); c.fillRect(11, 6, 4, 4);
      c.fillStyle = '#1f8f2e'; c.fillRect(2, 5, 9, 7); c.fillRect(4, 3, 5, 2);
      c.fillStyle = '#000'; c.fillRect(13, 7, 1, 1); c.restore();
      if (O.q && d0 > 0) {                               // темнота с глубиной
        const r = light() * 5, dg = c.createRadialGradient(tx + 8, ty + 8, r * 0.35, tx + 8, ty + 8, r);
        dg.addColorStop(0, 'rgba(0,0,0,0)'); dg.addColorStop(1, 'rgba(0,0,0,' + Math.min(0.88, 0.25 + d0 / 150) + ')');
        c.fillStyle = dg; c.fillRect(0, 0, 480, 320);
      }
    }
    // ---- управление
    const KM = {arrowleft: [-1, 0], a: [-1, 0], 'ф': [-1, 0], arrowright: [1, 0], d: [1, 0], 'в': [1, 0],
                arrowup: [0, -1], w: [0, -1], 'ц': [0, -1], arrowdown: [0, 1], s: [0, 1], 'ы': [0, 1]};
    document.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return;
      const k = e.key.toLowerCase();
      if (k === 'escape') { if (popOpen()) digClosePop(); else closeDigModal(); return; }
      if (KM[k]) { e.preventDefault(); digMove(KM[k][0], KM[k][1]); }
      else if (k === 'b' || k === 'и') { e.preventDefault(); digSurface(); }
    });
    const cvEl = $('dgCv');
    if (cvEl) cvEl.addEventListener('pointerdown', function (e) {
      const r = cvEl.getBoundingClientRect(), k = 480 / r.width, cam = camera();
      const dx = cam[0] + (((e.clientX - r.left) * k / T) | 0) - S.x, dy = cam[1] + (((e.clientY - r.top) * k / T) | 0) - S.y;
      if (!dx && !dy) return;
      Math.abs(dx) > Math.abs(dy) ? digMove(Math.sign(dx), 0) : digMove(0, Math.sign(dy));
    });
  })();

  /* ПОЛНОЭКРАННЫЙ РЕЖИМ (кнопка в шапке, заменяет бывшее бургер-меню) */
  window.toggleSiteFullscreen = function () {
    const enterIcon = document.getElementById('fullscreenEnterIcon');
    const exitIcon = document.getElementById('fullscreenExitIcon');
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
    document.addEventListener('fullscreenchange', () => {
      const isFs = !!document.fullscreenElement;
      if (enterIcon) enterIcon.style.display = isFs ? 'none' : 'block';
      if (exitIcon) exitIcon.style.display = isFs ? 'block' : 'none';
    }, { once: true });
  };

  // Боковая навигация: сворачивание до иконок и восстановление состояния.
  window.toggleDesktopSidebar = function() {
    document.body.classList.toggle('sidebar-collapsed');
    const collapsed = document.body.classList.contains('sidebar-collapsed');
    try { localStorage.setItem('nexora_sidebar_collapsed', collapsed ? '1' : '0'); } catch (e) {}
    const btn = document.getElementById('sidebarBurgerBtn');
    if (btn) btn.title = collapsed ? 'Развернуть меню' : 'Свернуть меню';
  };
  try {
    if (localStorage.getItem('nexora_sidebar_collapsed') === '1' && window.innerWidth > 900) document.body.classList.add('sidebar-collapsed');
  } catch (e) {}

  window.toggleFeedFilterPanel = function() {
    const panel = document.getElementById('feedFilterPanel');
    const btn = document.getElementById('feedFilterToggle');
    if (!panel) return;
    const willOpen = panel.hidden;
    panel.hidden = !willOpen;
    if (btn) { btn.classList.toggle('open', willOpen); btn.setAttribute('aria-expanded', String(willOpen)); }
  };

  function setFeedFilterPillActive(el) {
    const group = el && el.closest('.feed-filter-pills');
    if (group) group.querySelectorAll('.feed-filter-pill').forEach(b => b.classList.toggle('active', b === el));
  }
  document.addEventListener('click', (event) => {
    const wrap = document.querySelector('.feed-filter-wrap');
    const panel = document.getElementById('feedFilterPanel');
    const btn = document.getElementById('feedFilterToggle');
    if (wrap && panel && !wrap.contains(event.target) && !panel.hidden) {
      panel.hidden = true;
      if (btn) { btn.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
    }
  });

  // Открыть/закрыть кастомный выпадающий список
  function toggleCustomDropdown(menuId, event) {
    event.stopPropagation();
    const menu = document.getElementById(menuId);
    document.querySelectorAll('.custom-dropdown-menu').forEach(m => {
      if (m.id !== menuId) m.classList.remove('show');
    });
    menu.classList.toggle('show');
  }

  document.addEventListener('click', () => {
    document.querySelectorAll('.custom-dropdown-menu').forEach(m => m.classList.remove('show'));
    const sDropdown = document.getElementById('smartSearchDropdown');
    if (sDropdown) sDropdown.style.display = 'none';
    const headerSearch = document.getElementById('headerSearch');
    if (headerSearch) headerSearch.classList.remove('expanded');
  });

  // Раскрыть/свернуть поиск в шапке по клику на кнопку-лупу
  window.toggleHeaderSearch = function(forceState) {
    const headerSearch = document.getElementById('headerSearch');
    if (!headerSearch) return;
    const willOpen = forceState !== undefined ? forceState : !headerSearch.classList.contains('expanded');
    headerSearch.classList.toggle('expanded', willOpen);
    if (willOpen) {
      setTimeout(() => {
        const input = document.getElementById('searchInput');
        if (input) input.focus();
      }, 50);
    } else {
      const dropdown = document.getElementById('smartSearchDropdown');
      if (dropdown) dropdown.style.display = 'none';
    }
  };

  // Выбрать тип отображаемой ленты
  function selectFeedType(type, label, el) {
    currentFeedType = type;
    const labelEl = document.getElementById('btnTypeLabel'); if (labelEl) labelEl.textContent = label;
    setFeedFilterPillActive(el);
    renderPhotosGrid();
  }

  // Выбрать способ сортировки ленты
  function selectFeedSort(sort, label, el) {
    currentFeedSort = sort;
    const labelEl = document.getElementById('btnSortLabel'); if (labelEl) labelEl.textContent = label;
    setFeedFilterPillActive(el);
    renderPhotosGrid();
  }

  // Выбрать период фильтрации ленты по времени
  function selectFeedTime(time, label, el) {
    currentFeedTime = time;
    const labelEl = document.getElementById('btnTimeLabel'); if (labelEl) labelEl.textContent = label;
    setFeedFilterPillActive(el);
    renderPhotosGrid();
  }

  /* ===== АВТО-ОТКРЫТИЕ ВКЛАДКИ ПО ССЫЛКЕ ИЗ TELEGRAM-БОТА (?tab=...) ===== */
  // Поддерживаемые значения: ?tab=profile, ?tab=friends, ?tab=photos, ?tab=videos, ?tab=games, ?tab=dm, ?tab=newpost
  function applyStartTabFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (!tab) {
        // Нет параметра ?tab= — сайт открывается на гостевой книге по
        // умолчанию. Явно прогоняем через switchTab, чтобы правильно
        // подсветилась активная кнопка в нижнем мобильном меню.
        switchTab('main');
        return;
      }

      if (tab === 'profile') {
        // Профиль открывается отдельной функцией (подгружает данные пользователя),
        // но отображается как обычная страница, а не модалка поверх сайта
        openMyProfileModal();
      } else if (['main', 'newpost', 'photos', 'videos', 'games', 'friends', 'dm'].includes(tab)) {
        switchTab(tab);
      }

      // Убираем параметр из адресной строки, чтобы при обновлении страницы
      // пользователя не кидало обратно на ту же вкладку принудительно
      const cleanUrl = window.location.pathname + window.location.hash;
      window.history.replaceState({}, document.title, cleanUrl);
    } catch (e) {
      console.error('applyStartTabFromUrl error:', e);
    }
  }

  // Переключить активную вкладку сайта (профиль/друзья/лента и т.д.)
  // Если картинка аватара не загрузилась (битая ссылка/битый base64), вместо
  // "пустого"/прозрачного места показываем иконку-силуэт на сплошном фоне
  // блока (фон задаётся в CSS у .np-avatar-box / .dropdown-avatar), чтобы
  // профиль никогда не выглядел с прозрачным аватаром.
  function avatarImgFallback(imgEl) {
    const box = imgEl && imgEl.parentElement;
    if (!box) return;
    box.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:55%;height:55%;"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
  }

  // Вкладки, на которых футер (Поддержка/Разработка/Дизайн) вообще может быть показан
  const FOOTER_ELIGIBLE_TABS = ['games', 'newpost', 'main', 'extension'];

  // Обновляет видимость футера в зависимости от текущей вкладки и позиции скролла.
  // Футер скрыт по умолчанию и появляется плавно только после того, как
  // пользователь проскроллит вниз, и только на разрешённых вкладках.
  function updateFooterVisibility() {
    const footer = document.querySelector('.site-footer');
    if (!footer) return;
    const scrolledDown = window.scrollY > 120;
    if (footerTabEligible && scrolledDown) {
      footer.classList.add('footer-shown');
    } else {
      footer.classList.remove('footer-shown');
    }
  }

  let footerTabEligible = false;
  window.addEventListener('scroll', updateFooterVisibility, { passive: true });

  // Скрыть все обычные страницы контента (используется и переключением вкладок,
  // и открытием страницы профиля — профиль не входит в этот список, т.к.
  // управляется отдельно).
  function hideAllContentPages() {
    ['mainPage', 'newPostPage', 'photosPage', 'videosPage', 'gamesPage', 'arcadePage', 'friendsPage', 'dmPage', 'settingsPage', 'extensionPage'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
    const navExt = document.getElementById('navExtension');
    if (navExt) navExt.classList.remove('active');
  }

  // Переключить активную вкладку сайта: скрывает все страницы/пункты навигации
  // и показывает только ту, что соответствует tabName
  function switchTab(tabName) {
    // Если открыт полноэкранный просмотр поста — закрываем его, иначе он висит поверх новой вкладки
    const openedPostModal = document.getElementById('viewPostModal');
    if (openedPostModal && openedPostModal.classList.contains('show') && typeof closeViewPostModal === 'function') {
      closeViewPostModal();
    }
    const mainPage = document.getElementById('mainPage');
    const newPostPage = document.getElementById('newPostPage');
    const photosPage = document.getElementById('photosPage');
    const videosPage = document.getElementById('videosPage');
    const gamesPage = document.getElementById('gamesPage');
    const arcadePage = document.getElementById('arcadePage');
    const friendsPage = document.getElementById('friendsPage');
    const dmPage = document.getElementById('dmPage');
    const extensionPage = document.getElementById('extensionPage');
    const navExtension = document.getElementById('navExtension');

    const navMain = document.getElementById('navMain');
    const navNewPost = document.getElementById('navNewPost');
    const navPhotos = document.getElementById('navPhotos');
    const navVideos = document.getElementById('navVideos');
    const navGames = document.getElementById('navGames');
    const navDm = document.getElementById('navDm');

    mainPage.style.display = 'none';
    if (newPostPage) newPostPage.style.display = 'none';
    photosPage.style.display = 'none';
    videosPage.style.display = 'none';
    gamesPage.style.display = 'none';
    if (arcadePage) arcadePage.style.display = 'none';
    friendsPage.style.display = 'none';
    if (dmPage) dmPage.style.display = 'none';
    if (extensionPage) extensionPage.style.display = 'none';
    if (navExtension) navExtension.classList.remove('active');
    const settingsPageEl0 = document.getElementById('settingsPage');
    if (settingsPageEl0) settingsPageEl0.style.display = 'none';
    const profilePageEl = document.getElementById('userProfileModal');
    if (profilePageEl) profilePageEl.style.display = 'none';

    navMain.classList.remove('active');
    if (navNewPost) navNewPost.classList.remove('active');
    if (navPhotos) navPhotos.classList.remove('active');
    navVideos.classList.remove('active');
    navGames.classList.remove('active');
    if (navDm) navDm.classList.remove('active');

    // нижнее мобильное меню — активные состояния
    document.querySelectorAll('.mbn-item').forEach(l => l.classList.remove('active'));
    const mbnMap = { main: 'mbnPhotos', photos: 'mbnPhotos', videos: 'mbnVideos', games: 'mbnGames', dm: 'mbnDm', newpost: 'mbnNewPost', settings: 'mbnSettings' };
    const mbnEl = document.getElementById(mbnMap[tabName]);
    if (mbnEl) mbnEl.classList.add('active');
    document.querySelectorAll('.sidebar-link[data-side-tab]').forEach(link => {
      link.classList.toggle('active', link.dataset.sideTab === tabName);
    });
    const arcadeParent = document.getElementById('nxArcadeNavToggle');
    if (arcadeParent) arcadeParent.classList.toggle('active', tabName === 'arcade');

    if (tabName === 'main') {
      mainPage.style.display = 'block';
      navMain.classList.add('active');
    } else if (tabName === 'newpost') {
      if (!auth.currentUser) {
        // не авторизован — вместо вкладки показываем окно с объяснением, почему нельзя публиковать
        switchTab('main');
        openAuthRequiredModal('post');
        return;
      }
      if (newPostPage) newPostPage.style.display = 'block';
      if (navNewPost) navNewPost.classList.add('active');
    } else if (tabName === 'videos') {
      // Вкладку с видео могут просматривать и гости — авторизация нужна только для того,
      // чтобы предложить своё видео (см. openSuggestVideoModal)
      videosPage.style.display = 'block';
      navVideos.classList.add('active');
      renderVideosGrid();
    } else if (tabName === 'photos') {
      photosPage.style.display = 'block';
      if (navPhotos) navPhotos.classList.add('active');
      renderPhotosGrid();
    } else if (tabName === 'games') {
      gamesPage.style.display = 'block';
      navGames.classList.add('active');
    } else if (tabName === 'arcade') {
      if (arcadePage) arcadePage.style.display = 'block';
      nxShowArcadeTab('mini');
    } else if (tabName === 'friends') {
      friendsPage.style.display = 'block';
      renderFriendsList();
    } else if (tabName === 'dm') {
      if (dmPage) dmPage.style.display = 'block';
      if (navDm) navDm.classList.add('active');
    } else if (tabName === 'extension') {
      if (extensionPage) extensionPage.style.display = 'block';
      if (navExtension) navExtension.classList.add('active');
      if (typeof preloadLargoEgg === 'function') preloadLargoEgg();
    } else if (tabName === 'settings') {
      const settingsPageEl = document.getElementById('settingsPage');
      if (settingsPageEl) settingsPageEl.style.display = 'block';
    }

    // Футер разрешён только на вкладках "Игры" и "Создать пост", и то
    // появляется лишь после скролла вниз (см. updateFooterVisibility).
    footerTabEligible = FOOTER_ELIGIBLE_TABS.includes(tabName);
    updateFooterVisibility();

    lastActiveTab = tabName;

    maybeShowTabGuide(tabName);

    handleSmartSearch(searchQuery);
  }

  /* ===== ПЕРВОНАЧАЛЬНЫЙ ГАЙД ПО РАЗДЕЛУ (показывается один раз на устройстве) ===== */
  const TAB_GUIDES = {
    main:     { icon: '📖', title: 'ГОСТЕВАЯ КНИГА', text: 'Здесь можно оставить сообщение для всех гостей сайта. Войдите в аккаунт, чтобы писать — остальным сообщения видны без входа.' },
    photos:   { icon: '🖼️', title: 'ЛЕНТА', text: 'Здесь публикуются фото, видео и аудио от пользователей сайта. Ставьте лайки, пишите комментарии и делитесь своими постами.' },
    videos:   { icon: '▶️', title: 'ВИДОСЫ', text: 'Вы попали в раздел с предложкой видео на стримы. Каждое видео проходит модерацию — если его отклонили, значит оно не подошло под настроение и актуальный контент.' },
    games:    { icon: '🎮', title: 'ИГРЫ', text: 'Мини-игры сайта — кликер, бои и другие развлечения. Прогресс сохраняется на вашем аккаунте.' },
    dm:       { icon: '💬', title: 'ДМ', text: 'Личные сообщения с другими пользователями сайта. Переписка видна только вам и собеседнику.' },
    newpost:  { icon: '➕', title: 'СОЗДАТЬ ПОСТ', text: 'Опубликуйте своё фото, видео или аудио в общую ленту сайта.' },
    settings: { icon: '⚙️', title: 'НАСТРОЙКИ', text: 'Здесь собраны уведомления, смена темы оформления и вход в аккаунт.' }
  };

  const TAB_PAGE_IDS = { extension: 'extensionPage', main: 'mainPage', newpost: 'newPostPage', photos: 'photosPage', videos: 'videosPage', games: 'gamesPage', arcade: 'arcadePage', dm: 'dmPage', settings: 'settingsPage' };

  // Показать разовую подсказку по разделу (TAB_GUIDES), если она ещё не была показана
  function maybeShowTabGuide(tabName) {
    const info = TAB_GUIDES[tabName];
    if (!info) return;
    const storageKey = 'nexora_guide_seen_' + tabName;
    if (localStorage.getItem(storageKey)) return;

    const pageEl = document.getElementById(TAB_PAGE_IDS[tabName]);
    if (!pageEl) return;
    if (pageEl.querySelector('.tab-guide-card')) return; // уже вставлен ранее

    const card = document.createElement('div');
    card.className = 'tab-guide-card';
    card.id = 'tabGuide_' + tabName;
    card.innerHTML = `
      <div class="tab-guide-top">
        <div class="tab-guide-icon">${info.icon}</div>
        <div>
          <div class="tab-guide-eyebrow">Раздел</div>
          <div class="tab-guide-title">${info.title}</div>
        </div>
      </div>
      <div class="tab-guide-divider"></div>
      <p class="tab-guide-text">${info.text}</p>
      <button type="button" class="gb-send-btn tab-guide-close-btn" onclick="dismissTabGuide('${tabName}')">Понял, спс за гайд</button>
    `;
    pageEl.insertBefore(card, pageEl.firstChild);
  }

  window.dismissTabGuide = function (tabName) {
    localStorage.setItem('nexora_guide_seen_' + tabName, '1');
    const card = document.getElementById('tabGuide_' + tabName);
    if (card) card.remove();
  };

  /* УМНЫЙ ПОИСК */
  // Подсветка совпадения в тексте (безопасно: всё экранируется)
  function highlightMatch(text, q) {
    const src = String(text || '');
    const low = src.toLowerCase();
    const i = (low.length === src.length && q) ? low.indexOf(q) : -1;
    if (i < 0) return escapeHtml(src);
    return escapeHtml(src.slice(0, i)) + '<mark class="ss-hl">' + escapeHtml(src.slice(i, i + q.length)) + '</mark>' + escapeHtml(src.slice(i + q.length));
  }

  // Мини-превью публикации для строки поиска
  function searchThumbHTML(p) {
    const icon = (path) => `<span class="ss-thumb ss-thumb-icon"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg></span>`;
    if (p.isExternalLink) return icon('<path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11 4.93"/><path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07L13 19.07"/>');
    const src = getPostImages(p)[0] || '';
    const low = src.toLowerCase();
    if (!src) return icon('<path d="M4 6h16M4 12h16M4 18h10"/>');
    if (low.startsWith('data:audio/') || low.includes('.mp3') || low.includes('.wav') || low.includes('.ogg')) {
      return icon('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>');
    }
    if (p.isNSFW) return icon('<path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>');
    if (low.startsWith('data:video/') || low.includes('.mp4') || low.includes('.webm') || low.includes('.mov')) {
      return `<span class="ss-thumb"><video src="${escapeHtml(src)}#t=0.1" muted preload="metadata"></video></span>`;
    }
    return `<span class="ss-thumb"><img src="${escapeHtml(src)}" loading="lazy" alt=""></span>`;
  }

  let searchRequestId = 0;
  let searchUsersCache = { at: 0, list: null };

  // Список пользователей грузим не на каждую букву, а раз в 60 секунд
  function getSearchUsers() {
    if (searchUsersCache.list && Date.now() - searchUsersCache.at < 60000) return Promise.resolve(searchUsersCache.list);
    return db.collection('users').get().then(snapshot => {
      const list = [];
      snapshot.forEach(doc => list.push({ id: doc.id, ...doc.data() }));
      searchUsersCache = { at: Date.now(), list };
      return list;
    });
  }

  function handleSmartSearch(query) {
    searchQuery = query.toLowerCase().trim();

    document.querySelectorAll('.search-input').forEach(inp => {
      if (inp.value !== query && inp.id !== 'userSearchInput') inp.value = query;
    });

    const dropdown = document.getElementById('smartSearchDropdown');
    if (!dropdown) return;

    if (!searchQuery) {
      searchRequestId++;
      dropdown.style.display = 'none';
      dropdown.innerHTML = '';
      return;
    }

    const myRequest = ++searchRequestId;
    const q = searchQuery;
    const qTag = q.replace(/^#/, '');
    dropdown.style.display = 'block';
    if (!dropdown.innerHTML) dropdown.innerHTML = '<div style="color: var(--muted); font-size: 12px; text-align: center; padding: 10px;">Ищем везде...</div>';

    // Публикации из ленты (с превью)
    const matchedPosts = currentMessagesList.filter(m =>
      (m.image || m.isTextOnly) && m.accessMode !== 'link' && !isBlockedName(m.author) && !isAuthorHidden(m) && postMatchesQuery(m, q)
    );
    // Хэштеги: собираем из всех постов ленты, считаем сколько постов у каждого
    const tagCounts = {};
    currentMessagesList.forEach(m => {
      if (!(m.image || m.isTextOnly) || m.accessMode === 'link') return;
      extractHashtags(parsePostContent(m)).tags.forEach(t => {
        const k = t.toLowerCase();
        if (!tagCounts[k]) tagCounts[k] = { label: t, count: 0 };
        tagCounts[k].count++;
      });
    });
    const matchedTags = Object.keys(tagCounts).filter(k => qTag && k.includes(qTag))
      .sort((a, b) => (b.startsWith(qTag) - a.startsWith(qTag)) || (tagCounts[b].count - tagCounts[a].count)).slice(0, 4);

    const matchedComments = currentMessagesList.filter(m => m.accessMode !== 'link' && !m.image && !m.isTextOnly && (m.text || '').toLowerCase().includes(q));
    const matchedVideos = currentVideosList.filter(v => (v.title || '').toLowerCase().includes(q) || (v.category || '').toLowerCase().includes(q));
    const matchedGames = Array.from(document.querySelectorAll('.game-card')).filter(g => (g.getAttribute('data-title') || '').toLowerCase().includes(q) || g.textContent.toLowerCase().includes(q));

    const closeDd = () => { resetHeaderSearch(); };
    const addTitle = (text) => {
      const t = document.createElement('div');
      t.className = 'smart-search-section-title';
      t.textContent = text;
      dropdown.appendChild(t);
    };
    const addItem = (html, onClick, tag) => {
      const el = document.createElement(tag || 'div');
      el.className = 'smart-search-item';
      el.innerHTML = html;
      if (onClick) el.onclick = onClick;
      dropdown.appendChild(el);
      return el;
    };

    const render = (users) => {
      if (myRequest !== searchRequestId) return; // пока грузилось, пользователь уже ввёл другое
      dropdown.innerHTML = '';
      let hasResults = false;

      if (matchedPosts.length > 0) {
        hasResults = true;
        addTitle('Публикации');
        matchedPosts.slice(0, 5).forEach(p => {
          const parsed = extractHashtags(parsePostContent(p));
          addItem(`${searchThumbHTML(p)}<span class="ss-title">${highlightMatch(parsed.title, q)}</span>`, () => {
            closeDd();
            switchTab('photos');
            openViewPostModal(p.id);
          });
        });
      }

      if (matchedTags.length > 0) {
        hasResults = true;
        addTitle('Хэштеги');
        matchedTags.forEach(k => {
          const t = tagCounts[k];
          addItem(`<span class="ss-thumb ss-thumb-icon ss-thumb-hash">#</span><span class="ss-title">${highlightMatch(t.label, qTag)}</span><span class="ss-count">${t.count}</span>`, () => window.filterByHashtag(t.label));
        });
      }

      if (users && users.length) {
        const matchedUsers = users.filter(u => (u.username || '').toLowerCase().includes(q)).slice(0, 5);
        if (matchedUsers.length > 0) {
          hasResults = true;
          addTitle('Пользователи');
          matchedUsers.forEach(u => {
            const nm = u.username || 'Пользователь';
            const av = u.avatarUrl
              ? `<span class="ss-thumb ss-thumb-round"><img src="${escapeHtml(u.avatarUrl)}" alt="" onerror="this.remove()"></span>`
              : `<span class="ss-thumb ss-thumb-icon ss-thumb-round">${escapeHtml(nm.charAt(0).toUpperCase())}</span>`;
            addItem(`${av}<span class="ss-title">${highlightMatch(nm, q)}</span>`, () => {
              closeDd();
              openUserProfile(u.id, u.username, u.avatarUrl);
            });
          });
        }
      }

      if (matchedVideos.length > 0) {
        hasResults = true;
        addTitle('Видео из предложки');
        matchedVideos.slice(0, 4).forEach(v => {
          const platform = v.platform || 'youtube';
          const thumbUrl = v.thumbnailUrl || (platform === 'youtube' && v.videoId ? `https://img.youtube.com/vi/${v.videoId}/default.jpg` : '');
          const th = thumbUrl
            ? `<span class="ss-thumb"><img src="${escapeHtml(thumbUrl)}" loading="lazy" alt="" onerror="this.remove()"></span>`
            : `<span class="ss-thumb ss-thumb-icon">▶</span>`;
          const el = addItem(`${th}<span class="ss-title">${highlightMatch(v.title || 'Видео', q)}</span>`, closeDd, 'a');
          el.href = v.url; el.target = '_blank'; el.rel = 'noopener';
        });
      }

      if (matchedGames.length > 0) {
        hasResults = true;
        addTitle('Игры');
        matchedGames.forEach(g => {
          const gName = g.querySelector('.game-name').textContent;
          addItem(`<span class="ss-thumb ss-thumb-icon">🎮</span><span class="ss-title">${highlightMatch(gName, q)}</span>`, () => { closeDd(); switchTab('games'); });
        });
      }

      if (matchedComments.length > 0) {
        hasResults = true;
        addTitle('Гостевая книга');
        matchedComments.slice(0, 3).forEach(m => {
          addItem(`<span class="ss-title" style="white-space:nowrap;"><strong>@${escapeHtml(m.author)}:</strong> ${highlightMatch(m.text, q)}</span>`, () => { closeDd(); switchTab('main'); });
        });
      }

      if (!hasResults) {
        dropdown.innerHTML = '<div style="color: var(--muted); font-size: 13px; text-align: center; padding: 16px;">Ничего не найдено по вашему запросу</div>';
        return;
      }

      // Нижняя строка «Все результаты по «…»» — открывает ленту, отфильтрованную по запросу
      const all = document.createElement('div');
      all.className = 'smart-search-item ss-all-row';
      all.innerHTML = `<span class="ss-title">Все результаты по «${escapeHtml(query.trim())}»</span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`;
      all.onclick = () => window.showAllSearchResults(query.trim());
      dropdown.appendChild(all);
    };

    // Публикации/хэштеги показываем сразу, пользователей дозагружаем (кэш на 60 сек)
    render(searchUsersCache.list);
    getSearchUsers().then(render).catch(err => console.error(err));
  }

  const profileMenuBtn = document.getElementById('profileMenuBtn');
  const profileDropdown = document.getElementById('profileDropdown');
  const supportModal = document.getElementById('supportModal');
  const donateModal = document.getElementById('donateModal');
  const rulesModal = document.getElementById('rulesModal');
  const suggestVideoModal = document.getElementById('suggestVideoModal');
  const loginModal = document.getElementById('loginModal');
  const registerModal = document.getElementById('registerModal');
  const authRequiredModal = document.getElementById('authRequiredModal');
  const editProfileModal = document.getElementById('editProfileModal');
  const userProfileModal = document.getElementById('userProfileModal');
  const reportsModal = document.getElementById('reportsModal');
  const adminPanelModal = document.getElementById('adminPanelModal');
  const subsAdminModal = document.getElementById('subsAdminModal');
  const banAdminModal = document.getElementById('banAdminModal');
  const topDonatorsModal = document.getElementById('topDonatorsModal');
  const settingsModal = document.getElementById('settingsModal');
  const viewPostModal = document.getElementById('viewPostModal');

  profileMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    // Закрываем уведомления: stopPropagation не даёт сработать закрытию по клику вне
    const notifDd = document.getElementById('notifDropdown');
    if (notifDd) notifDd.classList.remove('show');
    profileDropdown.classList.toggle('show');
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.profile-dropdown-container')) {
      profileDropdown.classList.remove('show');
    }
  });

  // ---- Колокольчик уведомлений (кнопка + закрытие по клику вне) ----
  const notifBtn = document.getElementById('notifBtn');
  const notifDropdown = document.getElementById('notifDropdown');
  if (notifBtn) {
    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleNotifDropdown();
    });
  }
  document.addEventListener('click', (e) => {
    if (notifDropdown && !e.target.closest('.notif-dropdown-container')) {
      notifDropdown.classList.remove('show');
    }
  });

  // Открыть модалку поддержки
  function openSupportModal() { profileDropdown.classList.remove('show'); supportModal.classList.add('show'); }
  function closeSupportModal() { supportModal.classList.remove('show'); } // Закрыть модалку поддержки

  let selectedDonateAmount = null;
  let finalDonateAmount = null;

  // Открыть модалку доната
  function openDonateModal() {
    profileDropdown.classList.remove('show');
    donateModal.classList.add('show');
    resetDonateModal();
  }

  // Закрыть модалку доната
  function closeDonateModal() {
    donateModal.classList.remove('show');
    resetDonateModal();
  }

  // Открыть объединённую модалку "Поддержать проект" (подписка + донат)
  window.openSupportProjectModal = function() {
    if (profileDropdown) profileDropdown.classList.remove('show');
    document.getElementById('supportProjectModal').classList.add('show');
  };
  window.closeSupportProjectModal = function() {
    document.getElementById('supportProjectModal').classList.remove('show');
  };

  // ===== ПОДПИСКА (Premium / Lite) =====
  let chosenSubTier = null;
  let chosenSubPrice = null;

  window.openSubscriptionModal = function() {
    if (profileDropdown) profileDropdown.classList.remove('show');
    document.getElementById('subStepPlans').style.display = 'block';
    document.getElementById('subStepPay').style.display = 'none';
    const giftLite = document.getElementById('subGiftLiteBtn');
    const giftPremium = document.getElementById('subGiftPremiumBtn');
    const showGift = isAdmin() ? 'flex' : 'none';
    if (giftLite) giftLite.style.display = showGift;
    if (giftPremium) giftPremium.style.display = showGift;
    document.getElementById('subscriptionModal').classList.add('show');
  };

  window.closeSubscriptionModal = function() {
    document.getElementById('subscriptionModal').classList.remove('show');
  };

  window.selectSubPlan = function(tier, price) {
    if (!auth.currentUser || !currentUserProfile) {
      showToast('Нужно войти в аккаунт, чтобы оформить подписку', 'error');
      return;
    }
    chosenSubTier = tier;
    chosenSubPrice = price;
    document.getElementById('subChosenPlanText').textContent = tier === 'premium' ? 'PREMIUM (287 ₽/мес)' : 'LITE (132 ₽/мес)';
    document.getElementById('subStepPlans').style.display = 'none';
    document.getElementById('subStepPay').style.display = 'block';
  };

  window.backToSubPlans = function() {
    document.getElementById('subStepPlans').style.display = 'block';
    document.getElementById('subStepPay').style.display = 'none';
  };

  window.confirmSubPaid = function() {
    if (!chosenSubTier || !auth.currentUser) return;
    db.collection('reports').add({
      type: 'subscription',
      tier: chosenSubTier,
      amount: chosenSubPrice,
      userId: auth.currentUser.uid,
      username: currentUserProfile ? currentUserProfile.username : 'Пользователь',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
      showToast('Заявка отправлена! Подписка включится после проверки платежа админом.');
      closeSubscriptionModal();
    }).catch(err => {
      console.error(err);
      showToast('Ошибка отправки заявки. Попробуйте позже.', 'error');
    });
  };

  // Сбросить модалку доната к первому шагу
  function resetDonateModal() {
    selectedDonateAmount = null;
    finalDonateAmount = null;
    document.getElementById('donateStepAmount').style.display = 'block';
    document.getElementById('donateStepWarning').style.display = 'none';
    document.getElementById('donateStepNickname').style.display = 'none';
    document.getElementById('donateQrBox').classList.remove('show');
    document.getElementById('donateCustomAmountInput').style.display = 'none';
    document.getElementById('donateCustomAmountInput').value = '';
    document.getElementById('donateNicknameInput').value = '';
    document.querySelectorAll('#donateAmountsGrid .donate-amount-btn').forEach(b => b.classList.remove('active'));
  }

  // Выбрать сумму доната
  function selectDonateAmount(value, btnEl) {
    document.querySelectorAll('#donateAmountsGrid .donate-amount-btn').forEach(b => b.classList.remove('active'));
    btnEl.classList.add('active');
    const customInput = document.getElementById('donateCustomAmountInput');
    if (value === 'custom') {
      customInput.style.display = 'block';
      customInput.focus();
      selectedDonateAmount = 'custom';
    } else {
      customInput.style.display = 'none';
      selectedDonateAmount = value;
    }
  }

  // Перейти к шагу предупреждения перед донатом
  function proceedToDonateWarning() {
    let amount = selectedDonateAmount;
    if (amount === 'custom') {
      const customVal = parseFloat(document.getElementById('donateCustomAmountInput').value);
      if (!customVal || customVal <= 0) {
        showToast('Введите корректную сумму доната', 'error');
        return;
      }
      amount = customVal;
    }
    if (!amount) {
      showToast('Сначала выберите или введите сумму доната', 'error');
      return;
    }
    finalDonateAmount = amount;
    document.getElementById('donateWarningAmountText').textContent = `на сумму ${amount} ₽`;
    document.getElementById('donateStepAmount').style.display = 'none';
    document.getElementById('donateStepWarning').style.display = 'block';
  }

  // Вернуться от предупреждения к выбору суммы доната
  function backToDonateAmount() {
    document.getElementById('donateStepWarning').style.display = 'none';
    document.getElementById('donateStepAmount').style.display = 'block';
  }

  // Перейти к шагу ввода никнейма для доната
  function proceedToDonateNickname() {
    document.getElementById('donateStepWarning').style.display = 'none';
    document.getElementById('donateStepNickname').style.display = 'block';
  }

  // Вернуться от ввода никнейма к предупреждению
  function backToDonateWarning() {
    document.getElementById('donateStepNickname').style.display = 'none';
    document.getElementById('donateStepWarning').style.display = 'block';
  }

  // Показать QR-код для оплаты доната
  function showDonateQr() {
    document.getElementById('donateStepNickname').style.display = 'none';
    document.getElementById('donateQrBox').classList.add('show');
  }

  // Подтвердить, что донат отправлен
  function confirmDonateDone() {
    const nicknameRaw = document.getElementById('donateNicknameInput').value.trim();
    const displayName = nicknameRaw || 'Аноним';
    const reporterId = (auth.currentUser && auth.currentUser.displayName) ? auth.currentUser.displayName : 'Гость';
    const userId = auth.currentUser ? auth.currentUser.uid : null;

    db.collection('reports').add({
      type: 'donation',
      displayName: displayName,
      amount: finalDonateAmount,
      reporterId: reporterId,
      userId: userId,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
      showToast('Спасибо за поддержку! Как только мы подтвердим перевод, вы появитесь в топ-донатерах.');
      closeDonateModal();
    }).catch(err => {
      console.error(err);
      showToast('Спасибо за поддержку проекта!');
      closeDonateModal();
    });
  }

  // Запасной способ копирования текста (для браузеров без Clipboard API)
  function fallbackCopyText(text, onDone) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    if (onDone) onDone();
  }
  // Открыть модалку с правилами платформы
  function openRulesModal() { profileDropdown.classList.remove('show'); rulesModal.classList.add('show'); }
  function closeRulesModal() { rulesModal.classList.remove('show'); } // Закрыть модалку с правилами
  // Открыть модалку предложения видео
  function openSuggestVideoModal() {
    if (!auth.currentUser) {
      // гость — вместо формы показываем окно с объяснением, почему нужно авторизоваться
      openAuthRequiredModal('video');
      return;
    }
    suggestVideoModal.classList.add('show');
  }
  // Закрыть модалку предложения видео и очистить поле ввода
  function closeSuggestVideoModal() {
    suggestVideoModal.classList.remove('show');
    document.getElementById('suggestVideoUrl').value = '';
    document.getElementById('suggestVideoComment').value = '';
    document.getElementById('suggestPreviewBox').style.backgroundImage = 'none';
    document.getElementById('suggestPreviewText').style.display = 'block';
    suggestVideoId = null;
    suggestVideoTitle = '';
    suggestVideoPlatform = null;
    suggestVideoThumb = '';
    selectedSuggestCategory = 'Смешные';
    const paidOptions = document.getElementById('paidVideoOptions');
    const priceInput = document.getElementById('suggestVideoPrice');
    if (paidOptions) paidOptions.style.display = 'none';
    if (priceInput) priceInput.value = '';
    document.querySelectorAll('#suggestCategoryGrid .category-tag').forEach((b, i) => b.classList.toggle('selected', i === 0));
    const submitBtn = document.getElementById('submitVideoSuggestionBtn');
    if (submitBtn) submitBtn.textContent = 'Отправить';
  }

  // Открыть единое окно настроек (вкладки: пароль / входы / уведомления / чёрный список / скрытые авторы)
  window.openSettingsModal = function (tab) {
    profileDropdown.classList.remove('show');
    settingsModal.classList.add('show');
    switchSettingsTab(tab || 'password');
  };
  // Закрыть единое окно настроек
  window.closeSettingsModal = function () {
    settingsModal.classList.remove('show');
    const cp = document.getElementById('currentPasswordInput');
    const np = document.getElementById('newPasswordInput');
    if (cp) cp.value = '';
    if (np) np.value = '';
  };

  // Переключить вкладку в едином окне настроек
  window.switchSettingsTab = function (tab) {
    const tabs = { password: 'stTabPassword', logins: 'stTabLogins', notifs: 'stTabNotifs', blacklist: 'stTabBlacklist', hidden: 'stTabHidden' };
    const panes = { password: 'stPanePassword', logins: 'stPaneLogins', notifs: 'stPaneNotifs', blacklist: 'stPaneBlacklist', hidden: 'stPaneHidden' };
    Object.keys(tabs).forEach(key => {
      const tabEl = document.getElementById(tabs[key]);
      const paneEl = document.getElementById(panes[key]);
      if (tabEl) tabEl.classList.toggle('active', key === tab);
      if (paneEl) paneEl.style.display = key === tab ? 'block' : 'none';
    });
    if (tab === 'logins') fetchLoginLogs();
    if (tab === 'notifs') loadNotifSettingsUI();
    if (tab === 'blacklist') renderBlacklist();
    if (tab === 'hidden') renderHiddenAuthorsPane();
  };

  // Открыть страницу своего профиля
  function openMyProfileModal() {
    profileDropdown.classList.remove('show');
    const user = auth.currentUser;
    if (!user) {
      showToast('Войдите в аккаунт, чтобы посмотреть свой профиль!', 'error');
      openLoginModal();
      return;
    }
    openUserProfile(user.uid, currentUserProfile ? currentUserProfile.username : (user.displayName || 'User'), currentUserProfile ? currentUserProfile.avatarUrl : '');
  }

  // Отрисовать текущее состояние тумблеров настроек уведомлений
  function loadNotifSettingsUI() {
    const settings = (currentUserProfile && currentUserProfile.notifSettings) || {};
    const map = { likes: 'notifSettingLikeToggle', comments: 'notifSettingCommentToggle', subscribes: 'notifSettingSubscribeToggle' };
    Object.keys(map).forEach(key => {
      const el = document.getElementById(map[key]);
      if (!el) return;
      const isOn = settings[key] !== false; // по умолчанию включено
      el.classList.toggle('on', isOn);
    });
    if (!auth.currentUser) {
      showToast('Войдите в аккаунт, чтобы управлять настройками уведомлений', 'error');
    }
  }

  // Переключить настройку уведомлений (лайки/комментарии/подписчики) и сохранить в Firestore
  window.toggleNotifSetting = function(key) {
    const user = auth.currentUser;
    if (!user) {
      showToast('Войдите в аккаунт, чтобы управлять настройками уведомлений', 'error');
      return;
    }
    if (!currentUserProfile) currentUserProfile = {};
    if (!currentUserProfile.notifSettings) currentUserProfile.notifSettings = {};
    const currentVal = currentUserProfile.notifSettings[key] !== false;
    const newVal = !currentVal;
    currentUserProfile.notifSettings[key] = newVal;

    const map = { likes: 'notifSettingLikeToggle', comments: 'notifSettingCommentToggle', subscribes: 'notifSettingSubscribeToggle' };
    const el = document.getElementById(map[key]);
    if (el) el.classList.toggle('on', newVal);

    db.collection('users').doc(user.uid).set({
      notifSettings: currentUserProfile.notifSettings
    }, { merge: true }).catch(err => {
      console.error(err);
      showToast('Не удалось сохранить настройку', 'error');
    });
  };

  // Отрисовать текущее состояние тумблера приватности (видимость подписок/подписчиков)
  function loadPrivacySettingsUI() {
    const el = document.getElementById('privacyFollowStatsToggle');
    if (!el) return;
    const isOn = !currentUserProfile || currentUserProfile.showFollowStats !== false; // по умолчанию видно
    el.classList.toggle('on', isOn);
  }

  // Переключить настройку приватности профиля и сохранить в Firestore
  window.toggleProfilePrivacySetting = function(key) {
    const user = auth.currentUser;
    if (!user) {
      showToast('Войдите в аккаунт, чтобы управлять приватностью', 'error');
      return;
    }
    if (!currentUserProfile) currentUserProfile = {};
    const currentVal = currentUserProfile[key] !== false;
    const newVal = !currentVal;
    currentUserProfile[key] = newVal;

    const map = { showFollowStats: 'privacyFollowStatsToggle' };
    const el = document.getElementById(map[key]);
    if (el) el.classList.toggle('on', newVal);

    db.collection('users').doc(user.uid).set({
      [key]: newVal
    }, { merge: true }).then(() => {
      showToast(newVal ? 'Подписки и подписчики снова видны в профиле' : 'Подписки и подписчики скрыты от других');
    }).catch(err => {
      console.error(err);
      showToast('Не удалось сохранить настройку', 'error');
    });
  };

  // Сменить пароль пользователя через Firebase Auth
  function updatePasswordUser() {
    const currentPass = document.getElementById('currentPasswordInput').value;
    const newPass = document.getElementById('newPasswordInput').value;
    const user = auth.currentUser;

    if (!currentPass || !newPass) {
      showToast('Заполните все поля!', 'error');
      return;
    }
    if (newPass.length < 6) {
      showToast('Новый пароль должен быть не менее 6 символов!', 'error');
      return;
    }

    const credential = firebase.auth.EmailAuthProvider.credential(user.email, currentPass);
    user.reauthenticateWithCredential(credential).then(() => {
      return user.updatePassword(newPass);
    }).then(() => {
      closeSettingsModal();
      showToast('Пароль успешно изменен!');
    }).catch(err => {
      console.error(err);
      showToast('Ошибка смены пароля (неверный текущий пароль?)', 'error');
    });
  }

  // Записать факт входа в лог (для истории входов)
  function recordLoginLog(userId) {
    db.collection('users').doc(userId).collection('login_logs').add({
      device: navigator.userAgent,
      timestamp: firebase.firestore.FieldValue.serverTimestamp(),
      localTime: Date.now()
    }).catch(e => console.error(e));
  }

  // Загрузить историю входов пользователя
  function fetchLoginLogs() {
    const container = document.getElementById('loginLogsContainer');
    container.innerHTML = '<div style="color: var(--muted); text-align: center; padding: 20px;">Загрузка логов...</div>';
    const user = auth.currentUser;
    if (!user) {
      container.innerHTML = '<div style="color: var(--muted); text-align: center; padding: 20px;">Неавторизован</div>';
      return;
    }

    db.collection('users').doc(user.uid).collection('login_logs').orderBy('timestamp', 'desc').get().then(snapshot => {
      container.innerHTML = '';
      if (snapshot.empty) {
        container.innerHTML = '<div style="color: var(--muted); text-align: center; padding: 20px;">Логи входов пока отсутствуют</div>';
        return;
      }
      snapshot.forEach(doc => {
        const log = doc.data();
        const timeInfo = formatMessageTime(log.timestamp, log.localTime);
        const div = document.createElement('div');
        div.style.cssText = 'background: rgba(150,150,150,0.05); border: 1px solid var(--card-border); border-radius: 8px; padding: 12px; display: flex; flex-direction: column; gap: 4px;';
        div.innerHTML = `
          <div style="display: flex; justify-content: space-between; font-size: 12px; color: var(--accent); font-weight: 600;">
            <span>Успешный вход в аккаунт</span>
            <span>${timeInfo.display}</span>
          </div>
          <div style="font-size: 12.5px; color: var(--muted); word-break: break-all;">Устройство / Браузер: ${escapeHtml(log.device || 'Неизвестно')}</div>
        `;
        container.appendChild(div);
      });
    }).catch(err => {
      console.error(err);
      container.innerHTML = '<div style="color: var(--danger); text-align: center; padding: 20px;">Ошибка загрузки логов</div>';
    });
  }

  // Разобрать текст поста на заголовок и описание
  function parsePostContent(msg) {
    let title = 'Публикация';
    let desc = msg.text || '';

    if (msg.text) {
      let cleanText = msg.text.replace(/^\s*/, '');
      const match = cleanText.match(/\*\*(.*?)\*\*\n([\s\S]*)/);
      if (match) {
        title = match[1];
        desc = match[2];
      } else {
        const lines = cleanText.split('\n');
        if (lines.length > 0 && lines[0].trim().length > 0) {
          title = lines[0];
          desc = lines.slice(1).join('\n');
        }
      }
    }
    return { title, desc };
  }

  // Достаёт #хештеги из заголовка и описания поста: возвращает очищенные
  // title/desc и массив tags (без «#», без повторов). Сами данные поста не меняются.
  function extractHashtags(parsed) {
    const re = /(^|[\s(])#([\p{L}\p{N}_]{1,40})/gu;
    const tags = [];
    const seen = new Set();
    const strip = (str) => {
      if (!str) return str;
      return str.replace(re, (m, pre, tag) => {
        const key = tag.toLowerCase();
        if (!seen.has(key)) { seen.add(key); tags.push(tag); }
        return pre;
      }).replace(/[ \t]+\n/g, '\n').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    };
    const cleanTitle = strip(parsed.title);
    const cleanDesc = strip(parsed.desc);
    return {
      title: cleanTitle || parsed.title,
      desc: cleanDesc,
      tags: tags.slice(0, 12)
    };
  }

  function hashtagsHTML(tags, extraClass) {
    if (!tags || !tags.length) return '';
    return `<div class="post-hashtags ${extraClass || ''}">${tags.map(t => `<span class="post-hashtag" role="button" tabindex="0" title="Показать все посты с #${escapeHtml(t)}" data-tag="${escapeHtml(t)}" onclick="event.stopPropagation(); filterByHashtag(this.dataset.tag)">#${escapeHtml(t)}</span>`).join('')}</div>`;
  }


  // =====================================================================
  //  ИКОНКИ ПЛАТФОРМ ВХОДА (Telegram / Twitch) со ссылкой на аккаунт
  // =====================================================================
  const PROVIDER_SVG = {
    telegram: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.05 2.31 2.87 9.4c-1.24.5-1.23 1.19-.23 1.5l4.66 1.46 1.8 5.6c.22.6.36.85.75.85.3 0 .43-.14.6-.3l1.7-1.65 3.6 2.66c.66.37 1.14.18 1.3-.6l2.37-11.2c.24-1-.36-1.44-1.24-1.4zM9.6 13.86l7.6-6.53c.34-.28-.07-.42-.5-.16l-9.4 5.93-1.83-.6c-.4-.13-.4-.4.08-.6l7.14-2.75c.33-.13.63.08.5.6l-1.2 6.6c-.09.44-.35.55-.7.34l-1.94-1.43-.94.9c-.1.1-.19.19-.4.19z"/></svg>',
    twitch: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.6 0 6.4 5.2v13.6h4.6V22l3.5-3.2h3.5L23.6 13V0H11.6zm10 12-3 3h-3.5l-3 3v-3H8.2V1.7h13.4V12z"/><path d="M18.3 4.4h-1.7v5.2h1.7V4.4zM13.7 4.4H12v5.2h1.7V4.4z"/></svg>'
  };

  // Из данных профиля пользователя понять, какие платформы привязаны и куда вести ссылки
  function getProviderLinks(data, extra) {
    data = data || {};
    extra = extra || {};
    const out = [];
    // Telegram
    let tgName = (data.tgUsername || '').replace(/^@/, '');
    if (!tgName && data.telegramId && typeof data.username === 'string' && data.username.startsWith('@')) {
      tgName = data.username.slice(1); // старые аккаунты: ник хранился как «@username»
    }
    if (data.telegramId || tgName || extra.viaTelegram) {
      out.push({ type: 'telegram', title: tgName ? 'Telegram: @' + tgName : 'Вход через Telegram', href: tgName ? 'https://t.me/' + encodeURIComponent(tgName) : '' });
    }
    // Twitch
    const twLogin = (data.twitchLogin || extra.twitchLogin || '').toLowerCase();
    if (data.twitchId || twLogin || extra.viaTwitch) {
      out.push({ type: 'twitch', title: twLogin ? 'Twitch: ' + twLogin : 'Вход через Twitch', href: twLogin ? 'https://www.twitch.tv/' + encodeURIComponent(twLogin) : '' });
    }
    return out;
  }

  // HTML иконок: ссылка (если известен ник), иначе просто иконка
  function providerIconsHTML(links, cls) {
    return links.map(l => {
      const inner = PROVIDER_SVG[l.type];
      const klass = `provider-icon provider-${l.type} ${cls || ''}`;
      return l.href
        ? `<a class="${klass}" href="${escapeHtml(l.href)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(l.title)}" onclick="event.stopPropagation()">${inner}</a>`
        : `<span class="${klass} no-link" title="${escapeHtml(l.title)}">${inner}</span>`;
    }).join('');
  }

  // Кэш профилей авторов (чтобы не дёргать Firestore повторно при листании постов)
  const providerDocCache = {};
  function fetchProviderLinks(userId) {
    if (!userId || String(userId).startsWith('guest_')) return Promise.resolve([]);
    if (providerDocCache[userId]) return providerDocCache[userId];
    providerDocCache[userId] = primaryDb.collection('users').doc(userId).get()
      .then(d => getProviderLinks(d.exists ? d.data() : {}))
      .catch(() => { delete providerDocCache[userId]; return []; });
    return providerDocCache[userId];
  }

  // Иконки в строке «@ник» под именем автора в просмотре поста
  function fillReelProviders(msgId, userId) {
    fetchProviderLinks(userId).then(links => {
      const el = document.getElementById('reelProv_' + msgId);
      if (el) el.innerHTML = providerIconsHTML(links, 'provider-sm');
    });
  }

  // Иконки рядом с именем на странице профиля
  function renderProfileProviders(data, isMe) {
    const box = document.getElementById('modalUserProviderIcon');
    if (!box) return;
    const extra = {};
    if (isMe) {
      const u = auth.currentUser;
      extra.viaTelegram = !!localStorage.getItem(TG_ACTIVE_KEY);
      if (u && Array.isArray(u.providerData) && u.providerData.some(p => p.providerId === 'oidc.twitch')) extra.viaTwitch = true;
    }
    box.innerHTML = providerIconsHTML(getProviderLinks(data, extra));
  }

  // Единая блокировка прокрутки фона для полноэкранного просмотра и редактора профиля.
  // position:fixed надёжнее одного overflow:hidden: фон не прокручивается даже на мобильных браузерах.
  let nexoraLockedScrollY = null;
  function lockNexoraPageScroll() {
    if (nexoraLockedScrollY !== null) return;
    nexoraLockedScrollY = window.scrollY || window.pageYOffset || 0;
    document.body.classList.add('nexora-scroll-locked');
    document.body.style.position = 'fixed';
    document.body.style.top = `-${nexoraLockedScrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';
  }
  function unlockNexoraPageScroll() {
    if (nexoraLockedScrollY === null) return;
    const restoreY = nexoraLockedScrollY;
    nexoraLockedScrollY = null;
    document.body.classList.remove('nexora-scroll-locked');
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.left = '';
    document.body.style.right = '';
    document.body.style.width = '';
    window.scrollTo(0, restoreY);
  }

  // Открыть модалку просмотра поста
  // Список постов, доступных для пролистывания в модалке, и текущий индекс
  let reelsAllPosts = [];
  let reelsCurrentIndex = 0;
  // Блокировки, чтобы нельзя было проголосовать несколько раз, пока идёт запрос
  let voteLocksInProgress = {};

  // Открыть полноэкранный просмотр поста (режим "рилс") начиная с targetMsgId
  function openViewPostModal(targetMsgId, sourcePosts) {
    // Если открываем из ленты, используем именно её текущий отфильтрованный
    // и отсортированный список. Это не даёт модалке подменить текстовый пост
    // первым элементом общего кэша или открыть другой пост после фильтрации.
    const source = Array.isArray(sourcePosts) ? sourcePosts : currentMessagesList;
    const linkTarget = source.find(m => String(m.id) === String(targetMsgId))
      || currentMessagesList.find(m => String(m.id) === String(targetMsgId));

    if (linkTarget && linkTarget.accessMode === 'link') {
      reelsAllPosts = [linkTarget];
    } else {
      const seen = new Set();
      reelsAllPosts = source.filter(m => {
        if (!m || !m.id || m.accessMode === 'link' || isBlockedName(m.author)) return false;
        const key = String(m.id);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      // Если целевой пост не попал в переданный набор (например, вызов из поиска),
      // добавляем его явно, чтобы никогда не переключаться на случайную публикацию.
      if (linkTarget && !reelsAllPosts.some(m => String(m.id) === String(targetMsgId))) {
        reelsAllPosts.unshift(linkTarget);
      }
    }

    if (reelsAllPosts.length === 0) {
      showToast('Пост больше недоступен', 'error');
      return;
    }

    const targetIndex = reelsAllPosts.findIndex(m => String(m.id) === String(targetMsgId));
    if (targetIndex === -1) {
      showToast('Не удалось найти выбранный пост', 'error');
      return;
    }
    reelsCurrentIndex = targetIndex;

    renderReelCard(reelsCurrentIndex);
    viewPostModal.classList.add('show');
    // Блокируем скролл страницы позади модалки — иначе фон остаётся
    // прокрученным и это мешает свайпать/листать пост.
    lockNexoraPageScroll();
  }

  // Отрисовать один пост по индексу в списке reelsAllPosts (постраничный просмотр, вместо общего скролла)
  function renderReelCard(index) {
    const reelsContainer = document.getElementById('reelsContainer');
    if (!reelsContainer) return;
    reelsContainer.innerHTML = '';
    clearAlbumHintTimers();

    const msg = reelsAllPosts[index];
    if (!msg) return;

    const parsed = extractHashtags(parsePostContent(msg));
    const timeInfo = formatMessageTime(msg.createdAt, msg.localTime);
    const { votesUp, votesDown } = getPostVoteCounts(msg);
    const score = votesUp - votesDown;
    const myVote = localStorage.getItem(`postvote_${msg.id}`); // 'up' | 'down' | null
    const isPostSaved = loadSavedPosts().includes(msg.id);
    const viewsCount = msg.views || 0;
    registerPostView(msg.id);

    let avatarHTML = msg.avatarUrl 
      ? `<img src="${escapeHtml(msg.avatarUrl)}" alt="Avatar">` 
      : (msg.author || 'A')[0].toUpperCase();

    const isNsfwHidden = !!msg.isNSFW && !window.revealedNsfwIds.has(msg.id);
    const albumImgs = getPostImages(msg);
    const isAlbum = albumImgs.length > 1;

    let mediaHTML = '';
    if (isAlbum) {
      window.reelAlbumIndexes[msg.id] = window.reelAlbumIndexes[msg.id] || 0;
      const startIdx = window.reelAlbumIndexes[msg.id];
      const firstSrc = albumImgs[startIdx];
      const firstIsVideo = firstSrc.startsWith('data:video/') || firstSrc.includes('.mp4') || firstSrc.includes('.webm');
      const dotsHTML = albumImgs.map((_, i) => `<span class="album-dot ${i === startIdx ? 'active' : ''}" onclick="goToAlbumSlide('${msg.id}', ${i}, event)"></span>`).join('');
      mediaHTML = `
        <div class="reel-media-frame">
          <div id="albumFrame_${msg.id}" class="reel-media-frame${isNsfwHidden ? ' nsfw-blurred' : ''}" data-nsfw-media="${msg.id}">
            ${firstIsVideo
              ? `<video controls src="${escapeHtml(firstSrc)}"></video>`
              : `<img src="${escapeHtml(firstSrc)}" alt="Media" onclick="openAlbumLightbox('${msg.id}', event)" />`}
          </div>
          <div class="album-nav-arrow prev" onclick="changeAlbumSlide('${msg.id}', -1, event)"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg></div>
          <div class="album-nav-arrow next" onclick="changeAlbumSlide('${msg.id}', 1, event)"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg></div>
          <div class="album-dots-row">${dotsHTML}</div>
          <div class="album-hint-badge" id="albumHint_${msg.id}"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>Это альбом, можно листать</div>
          ${isNsfwHidden ? nsfwOverlayHTML(msg.id, false) : ''}
        </div>
      `;
    } else if (msg.image) {
      if (msg.isExternalLink) {
        mediaHTML = `<a href="${escapeHtml(msg.image)}" target="_blank" rel="noopener" style="display: flex; align-items: center; justify-content: center; gap: 10px; height: 260px; background: rgba(59,130,246,0.1); border: 1px dashed var(--accent); border-radius: 10px; color: var(--accent); font-weight: 700; font-size: 15px; text-decoration: none;">Открыть файл по ссылке</a>`;
      } else if (msg.image.startsWith('data:video/') || msg.image.includes('.mp4') || msg.image.includes('.webm')) {
        mediaHTML = `<div class="reel-media-frame"><div class="reel-media-frame${isNsfwHidden ? ' nsfw-blurred' : ''}" data-nsfw-media="${msg.id}"><video controls src="${escapeHtml(msg.image)}"></video></div>${isNsfwHidden ? nsfwOverlayHTML(msg.id, false) : ''}</div>`;
      } else if (msg.image.startsWith('data:audio/') || msg.image.includes('.mp3') || msg.image.includes('.wav')) {
        mediaHTML = window.buildAudioPlayerHTML(msg.image, msg.fileName || parsed.title || 'audio');
      } else {
        mediaHTML = `<div class="reel-media-frame"><div class="reel-media-frame${isNsfwHidden ? ' nsfw-blurred' : ''}" data-nsfw-media="${msg.id}"><img src="${escapeHtml(msg.image)}" alt="Media" onclick="openAlbumLightbox('${msg.id}', event)" /></div>${isNsfwHidden ? nsfwOverlayHTML(msg.id, false) : ''}</div>`;
      }
    } else {
      // Пост без медиа (текстовый) — показываем аккуратную текстовую карточку вместо пустого чёрного поля
      mediaHTML = `<div class="reel-textonly-frame"><div class="reel-textonly-card"><div class="reel-textonly-title">${escapeHtml(parsed.title)}</div>${parsed.desc ? `<div class="reel-textonly-desc">${richText(parsed.desc)}</div>` : ''}</div></div>`;
    }

    const card = document.createElement('div');
    card.className = 'reel-card' + (!msg.image && !getPostImages(msg).length ? ' is-text-post' : '');
    card.id = `reel_card_${msg.id}`;

    const isSubscribed = !!(currentUserProfile && currentUserProfile.subscriptions && currentUserProfile.subscriptions.includes(msg.userId || msg.author));
    const subBadgeIcon = isSubscribed
      ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`;

    card.innerHTML = `
      <div class="reel-media-col">
        ${mediaHTML}
      </div>
      <div class="reel-sidebar">
      <div class="reel-sidebar-scroll">
      <div class="reel-header">
        <div class="reel-avatar-wrap">
          <div class="reel-avatar ${premiumUsersMap[msg.userId] && premiumUsersMap[msg.userId].subTier === 'premium' ? 'avatar-frame-premium' : (premiumUsersMap[msg.userId] && premiumUsersMap[msg.userId].subTier === 'lite' ? 'avatar-frame-lite' : '')}" onclick="openUserProfile('${escapeHtml(msg.userId || '')}', '${escapeHtml(msg.author || '')}', '${escapeHtml(msg.avatarUrl || '')}')" title="Посмотреть профиль">
            ${avatarHTML}
          </div>
          <div class="reel-subscribe-badge ${isSubscribed ? 'subscribed' : ''}" id="subBadge_${msg.id}" aria-hidden="true">${subBadgeIcon}</div>
        </div>
        <div class="reel-author-col">
          <div class="reel-author-top-row">
            <span class="reel-author-name" ${getUserNameStyle(msg.userId)} onclick="openUserProfile('${escapeHtml(msg.userId || '')}', '${escapeHtml(msg.author || '')}', '${escapeHtml(msg.avatarUrl || '')}')" style="cursor: pointer;">${escapeHtml(msg.author || 'Пользователь')}</span>${getUserBadgeHTML(msg.userId)}
            <span class="reel-date">${timeInfo.display}</span>
          </div>
          <div class="reel-author-handle-row">
            <span class="reel-provider-icons" id="reelProv_${msg.id}"></span>
            <span class="reel-author-handle">@${escapeHtml(msg.author || '')}</span>
          </div>
        </div>
        <div class="reel-header-actions">
          <button type="button" class="reel-follow-btn ${isSubscribed ? 'subscribed' : ''}" id="reelFollow_${msg.id}" onclick="event.stopPropagation(); toggleAuthorSubscription('${escapeHtml(msg.userId || msg.author || '')}', '${escapeHtml(msg.author || '')}', '${msg.id}')">${isSubscribed ? 'Вы подписаны' : 'Подписаться'}</button>
          <button type="button" class="reel-more-btn" onclick="openPostMenu(event, '${msg.id}')" title="Ещё" aria-label="Ещё">
            <svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>
          </button>
        </div>
      </div>

      <div class="reel-title">${escapeHtml(parsed.title)}</div>
      ${parsed.desc ? `<div class="reel-desc">${richText(parsed.desc)}</div>` : ''}
      ${hashtagsHTML(parsed.tags, 'reel-hashtags')}

      <div class="reel-actions-bar">
        <div class="reel-action-group">
          <div class="reel-vote-widget" id="voteWidget_${msg.id}">
            <button class="vote-btn vote-btn-up ${myVote === 'up' ? 'active' : ''}" onclick="handlePostVote('${msg.id}', 'up')" title="Нравится">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"></polyline></svg>
            </button>
            <span class="vote-score-badge ${myVote === 'up' ? 'is-up' : ''} ${myVote === 'down' ? 'is-down' : ''}" id="reel_like_count_${msg.id}">${score}</span>
            <button class="vote-btn vote-btn-down ${myVote === 'down' ? 'active' : ''}" onclick="handlePostVote('${msg.id}', 'down')" title="Не нравится">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
            </button>
          </div>
          <button class="reel-act-btn" onclick="downloadPostMedia('${msg.id}')" title="Скачать файл">
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
          </button>
          <button class="reel-act-btn" onclick="copyPostLink('${msg.id}')" title="Скопировать ссылку">
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11 4.93"></path><path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07L13 19.07"></path></svg>
          </button>
          <button class="reel-act-btn ${isPostSaved ? 'active' : ''}" onclick="toggleSavedPost('${msg.id}'); this.classList.toggle('active')" title="Сохранить">
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4.75A1.75 1.75 0 0 1 7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-4-6 4z"/></svg>
          </button>
          <button class="reel-act-btn" onclick="reportMessage('${msg.id}')" title="Пожаловаться">
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V4"></path><path d="M4 4h14l-2.5 4L18 12H4"></path></svg>
          </button>
          ${isAdmin() ? `<button class="reel-act-btn" style="color: var(--danger);" onclick="deleteMessage('${msg.id}')" title="Удалить"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"></path></svg></button>` : ''}
        </div>

        <div class="reel-views-count">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg> <span>${viewsCount}</span>
        </div>
      </div>

      <div class="reel-comments-section">
        <div class="reel-comments-header">
          <span id="reel_comment_title_${msg.id}">0 комментариев</span>
          <button type="button" class="reel-comments-sort" id="reelCommentSort_${msg.id}" onclick="toggleReelCommentSort('${msg.id}')">⇅ По рейтингу</button>
        </div>

        <div class="reel-comments-list" id="reelCommentsList_${msg.id}">
          <div style="color: var(--muted); font-size: 12.5px; text-align: center; padding: 10px;">Загрузка комментариев...</div>
        </div>
      </div>
      </div>

      <div class="reel-comment-input-box">
        <div class="reel-avatar" style="width: 36px; height: 36px; font-size: 14px;">
          ${currentUserProfile && currentUserProfile.avatarUrl ? `<img src="${escapeHtml(currentUserProfile.avatarUrl)}">` : (currentUserProfile ? currentUserProfile.username[0].toUpperCase() : 'G')}
        </div>
        <div class="reel-input-wrapper">
          <input type="text" class="reel-comment-input" id="reelInput_${msg.id}" placeholder="Введите комментарий..." oninput="handleReelInputState('${msg.id}')" onkeydown="if(event.key==='Enter') submitReelComment('${msg.id}')" />
          <div class="reel-comment-input-bottom">
            <div class="comment-emoji-picker-container">
              <button type="button" class="comment-emoji-btn" onclick="toggleCommentEmojiPicker('${msg.id}')" title="Эмодзи">
                <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M8 14s1.5 2 4 2 4-2 4-2"></path><line x1="9" y1="9" x2="9.01" y2="9"></line><line x1="15" y1="9" x2="15.01" y2="9"></line></svg>
              </button>
              <button type="button" class="comment-emoji-btn sticker-btn" onclick="openStickerPickerFor(event, this, 'reelInput_${msg.id}')" title="Стикеры" aria-label="Стикеры">
                <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6"></path><path d="M20 12h-5a2 2 0 0 0-2 2v6z"></path><circle cx="9" cy="10" r="0.8" fill="currentColor"></circle><circle cx="15" cy="10" r="0.8" fill="currentColor"></circle><path d="M9 14.5c.8.8 2 1.2 3 1"></path></svg>
              </button>
              <div class="comment-emoji-popup" id="commentPicker_${msg.id}">
                <button type="button" class="picker-emoji-opt" onclick="insertCommentEmoji('${msg.id}', '😀')">😀</button>
                <button type="button" class="picker-emoji-opt" onclick="insertCommentEmoji('${msg.id}', '😂')">😂</button>
                <button type="button" class="picker-emoji-opt" onclick="insertCommentEmoji('${msg.id}', '😍')">😍</button>
                <button type="button" class="picker-emoji-opt" onclick="insertCommentEmoji('${msg.id}', '😢')">😢</button>
                <button type="button" class="picker-emoji-opt" onclick="insertCommentEmoji('${msg.id}', '😡')">😡</button>
                <button type="button" class="picker-emoji-opt" onclick="insertCommentEmoji('${msg.id}', '👍')">👍</button>
                <button type="button" class="picker-emoji-opt" onclick="insertCommentEmoji('${msg.id}', '❤')">❤</button>
                <button type="button" class="picker-emoji-opt" onclick="insertCommentEmoji('${msg.id}', '🔥')">🔥</button>
                <button type="button" class="picker-emoji-opt" onclick="insertCommentEmoji('${msg.id}', '💀')">💀</button>
                <button type="button" class="picker-emoji-opt" onclick="insertCommentEmoji('${msg.id}', '🚀')">🚀</button>
                <button type="button" class="picker-emoji-opt" onclick="insertCommentEmoji('${msg.id}', '⭐')">⭐</button>
                <button type="button" class="picker-emoji-opt" onclick="insertCommentEmoji('${msg.id}', '💯')">💯</button>
              </div>
            </div>
            <button class="reel-submit-comment-btn" id="reelSubmitBtn_${msg.id}" onclick="submitReelComment('${msg.id}')">Оставить комментарий</button>
          </div>
        </div>
      </div>
      </div>
    `;

    card.querySelector('.reel-comments-header').after(card.querySelector('.reel-comment-input-box'));
    card.querySelector('.reel-comment-input').placeholder = 'Напишите комментарий';
    card.querySelector('.reel-submit-comment-btn').textContent = 'Отправить';
    const picture = card.querySelector('.reel-media-col .reel-media-frame img');
    if (picture && !isNsfwHidden) {
      const backdrop = document.createElement('img');
      backdrop.className = 'nx-backdrop'; backdrop.alt = ''; backdrop.src = picture.getAttribute('src');
      card.querySelector('.reel-media-col').prepend(backdrop);
    }
    reelsContainer.appendChild(card);
    listenReelComments(msg.id);
    fillReelProviders(msg.id, msg.userId);
    reelsContainer.scrollTop = 0;
    updateReelsNavButtons();
    if (isAlbum) scheduleAlbumHint(msg.id);
  }

  // Показать/скрыть стрелки "пред./след. пост" в зависимости от позиции в списке
  function updateReelsNavButtons() {
    const up = document.getElementById('nxReelUp');
    const down = document.getElementById('nxReelDown');
    if (up) up.disabled = reelsCurrentIndex <= 0;
    if (down) down.disabled = reelsCurrentIndex >= reelsAllPosts.length - 1;
    const prevBtn = document.getElementById('reelsPrevBtn');
    const nextBtn = document.getElementById('reelsNextBtn');
    if (prevBtn) prevBtn.style.display = reelsCurrentIndex > 0 ? 'flex' : 'none';
    if (nextBtn) nextBtn.style.display = reelsCurrentIndex < reelsAllPosts.length - 1 ? 'flex' : 'none';
  }

  // Перейти к следующему посту (стрелка вправо)
  window.reelsGoNext = function() {
    if (reelsCurrentIndex < reelsAllPosts.length - 1) {
      reelsCurrentIndex++;
      renderReelCard(reelsCurrentIndex);
      flashReelsEdge('right');
    }
  };

  // Перейти к предыдущему посту (стрелка влево)
  window.reelsGoPrev = function() {
    if (reelsCurrentIndex > 0) {
      reelsCurrentIndex--;
      renderReelCard(reelsCurrentIndex);
      flashReelsEdge('left');
    }
  };

  // Подсветить край экрана синим при переключении поста
  let reelsEdgeGlowTimeout = null;
  // Кратковременно подсветить левый/правый край экрана синим свечением
  function flashReelsEdge(side) {
    const el = document.getElementById(side === 'left' ? 'reelsEdgeGlowLeft' : 'reelsEdgeGlowRight');
    if (!el) return;
    el.classList.remove('flash');
    void el.offsetWidth; // форсируем перезапуск CSS-анимации
    el.classList.add('flash');
    clearTimeout(reelsEdgeGlowTimeout);
    reelsEdgeGlowTimeout = setTimeout(() => el.classList.remove('flash'), 500);
  }

  // Единый обработчик Esc: закрывает то, что сейчас открыто сверху —
  // лайтбокс фото → любую модалку → развёрнутый просмотр поста → страницу
  // профиля → мобильное меню → уведомления/меню профиля → раскрытый поиск.
  // Стрелки влево/вправо продолжают листать фото в лайтбоксе или посты в ленте.
  document.addEventListener('keydown', (e) => {
    const lightbox = document.getElementById('albumLightbox');
    if (lightbox && lightbox.classList.contains('show')) {
      if (e.key === 'Escape') window.closeAlbumLightbox();
      else if (e.key === 'ArrowRight') window.lightboxGoSlide(1);
      else if (e.key === 'ArrowLeft') window.lightboxGoSlide(-1);
      return;
    }

    if (e.key === 'Escape') {
      const openModal = document.querySelector('.modal-overlay.show');
      const profilePageEl = document.getElementById('userProfileModal');
      const profileOpen = profilePageEl && profilePageEl.style.display === 'block';
      const notifDropdownEl = document.getElementById('notifDropdown');
      const profileDropdownEl = document.getElementById('profileDropdown');
      const headerSearchEl = document.getElementById('headerSearch');

      if (viewPostModal && viewPostModal.classList.contains('show')) {
        closeViewPostModal();
      } else if (openModal) {
        if (openModal.id === 'editProfileModal') closeEditProfileModal();
        else openModal.classList.remove('show');
      } else if (profileOpen) {
        closeUserProfileModal();
      } else if (notifDropdownEl && notifDropdownEl.classList.contains('show')) {
        notifDropdownEl.classList.remove('show');
      } else if (profileDropdownEl && profileDropdownEl.classList.contains('show')) {
        profileDropdownEl.classList.remove('show');
      } else if (headerSearchEl && headerSearchEl.classList.contains('expanded')) {
        window.toggleHeaderSearch(false);
        const searchInput = document.getElementById('searchInput');
        if (searchInput) searchInput.blur();
      }
      return;
    }

    if (!viewPostModal || !viewPostModal.classList.contains('show')) return;
    if (e.key === 'ArrowRight') window.reelsGoNext();
    else if (e.key === 'ArrowLeft') window.reelsGoPrev();
  });

  // Голосование за пост: один пользователь — один голос (лайк ИЛИ дизлайк, не оба сразу)
  window.handlePostVote = function(msgId, direction) {
    if (voteLocksInProgress[msgId]) return; // защита от повторных кликов, пока идёт запрос
    voteLocksInProgress[msgId] = true;

    const voteKey = `postvote_${msgId}`;
    const currentVote = localStorage.getItem(voteKey); // 'up' | 'down' | null
    const msgRef = db.collection('messages').doc(msgId);

    db.runTransaction(async (transaction) => {
      const doc = await transaction.get(msgRef);
      if (!doc.exists) throw new Error('NOT_FOUND');
      const data = doc.data();
      let votesUp = Number(data.votesUp || (data.reactions && data.reactions['👍']) || 0);
      let votesDown = Number(data.votesDown || (data.reactions && data.reactions['👎']) || 0);

      if (currentVote === direction) {
        // Повторное нажатие на уже активную кнопку — отменяем голос
        if (direction === 'up') votesUp = Math.max(0, votesUp - 1);
        else votesDown = Math.max(0, votesDown - 1);
      } else {
        // Убираем предыдущий голос пользователя (если был) и ставим новый
        if (currentVote === 'up') votesUp = Math.max(0, votesUp - 1);
        if (currentVote === 'down') votesDown = Math.max(0, votesDown - 1);
        if (direction === 'up') votesUp += 1; else votesDown += 1;
      }

      transaction.update(msgRef, { votesUp, votesDown });
      return { votesUp, votesDown };
    }).then((result) => {
      const newVote = (currentVote === direction) ? null : direction;
      if (newVote) localStorage.setItem(voteKey, newVote);
      else localStorage.removeItem(voteKey);
      const votedPost = currentMessagesList.find(m => m.id === msgId);
      if (newVote === 'up' && auth.currentUser && votedPost && votedPost.userId && !localStorage.getItem(`likenotified_${msgId}`)) {
        localStorage.setItem(`likenotified_${msgId}`, '1');
        sendPersonalNotification(votedPost.userId, 'like', 'Новый лайк', `${(currentUserProfile && currentUserProfile.username) || 'Пользователь'} оценил(а) ваш пост`);
      }

      // Точечно обновляем DOM без полного ререндера поста (не сбивает скролл/комментарии)
      const scoreEl = document.getElementById(`reel_like_count_${msgId}`);
      if (scoreEl) {
        scoreEl.textContent = result.votesUp - result.votesDown;
        scoreEl.classList.toggle('is-up', newVote === 'up');
        scoreEl.classList.toggle('is-down', newVote === 'down');
      }
      const widget = document.getElementById(`voteWidget_${msgId}`);
      if (widget) {
        const upBtn = widget.querySelector('.vote-btn-up');
        const downBtn = widget.querySelector('.vote-btn-down');
        if (upBtn) upBtn.classList.toggle('active', newVote === 'up');
        if (downBtn) downBtn.classList.toggle('active', newVote === 'down');
      }

      // Обновляем локальный кэш, чтобы счёт был верным при повторном открытии/пересортировке
      const cachedMsg = currentMessagesList.find(m => m.id === msgId);
      if (cachedMsg) {
        cachedMsg.votesUp = result.votesUp;
        cachedMsg.votesDown = result.votesDown;
      }
      const cachedReel = reelsAllPosts.find(m => m.id === msgId);
      if (cachedReel) {
        cachedReel.votesUp = result.votesUp;
        cachedReel.votesDown = result.votesDown;
      }
    }).catch(err => {
      console.error(err);
      if (err.message === 'NOT_FOUND') {
        showToast('Пост не найден', 'error');
      } else {
        showToast('Ошибка голосования, попробуйте ещё раз', 'error');
      }
    }).finally(() => {
      voteLocksInProgress[msgId] = false;
    });
  };

  // Учёт РЕАЛЬНЫХ просмотров поста. Засчитываем не более одного просмотра
  // с одного устройства/браузера на пост (флаг в localStorage), инкрементируем
  // счётчик в Firestore и сразу обновляем локальный кэш, чтобы цифра на экране
  // была актуальной без перезагрузки страницы.
  const viewedPostsRegistering = new Set();
  // Засчитать просмотр поста для конкретного msgId (см. пояснение выше)
  function registerPostView(msgId) {
    if (!msgId) return;
    const viewKey = `viewed_post_${msgId}`;
    if (localStorage.getItem(viewKey) === 'true') return;
    if (viewedPostsRegistering.has(msgId)) return;
    viewedPostsRegistering.add(msgId);

    localStorage.setItem(viewKey, 'true');

    db.collection('messages').doc(msgId).update({
      views: firebase.firestore.FieldValue.increment(1)
    }).then(() => {
      const cachedMsg = currentMessagesList.find(m => m.id === msgId);
      if (cachedMsg) cachedMsg.views = (cachedMsg.views || 0) + 1;
      const cachedReel = reelsAllPosts.find(m => m.id === msgId);
      if (cachedReel) cachedReel.views = (cachedReel.views || 0) + 1;

      const viewsEl = document.querySelector(`#reelsContainer .reel-views-count span`);
      if (viewsEl && cachedReel) viewsEl.textContent = cachedReel.views;
      updateGlobalStatistics();
    }).catch(err => {
      // Если по какой-то причине запись не удалась — не блокируем повторные попытки навсегда
      localStorage.removeItem(viewKey);
      viewedPostsRegistering.delete(msgId);
      console.error('Ошибка учёта просмотра:', err);
    });
  }

  // Включить/выключить кнопку отправки в зависимости от заполненности поля комментария
  function handleReelInputState(msgId) {
    const input = document.getElementById(`reelInput_${msgId}`);
    const btn = document.getElementById(`reelSubmitBtn_${msgId}`);
    if (input && btn) {
      if (input.value.trim().length > 0) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    }
  }

  // Подписаться на комментарии к посту в реальном времени
  // Удалить комментарий к посту (доступно только админам)
  window.deleteReelComment = function(msgId, commentId, event) {
    if (event) event.stopPropagation();
    if (!isAdmin()) {
      showToast('Недостаточно прав!', 'error');
      return;
    }
    if (!confirm('Удалить этот комментарий?')) return;
    db.collection('messages').doc(msgId).collection('comments').doc(commentId).delete().then(() => {
      showToast('Комментарий удалён');
    }).catch(err => {
      showToast('Ошибка удаления', 'error');
    });
  };

  // Подписаться на живое обновление комментариев к посту msgId (режим "рилс")
  const reelCommentSortModes = {};
  const reelCommentUnsubscribers = {};
  const reelCommentVoteLocks = {};
  window.handleReelCommentVote = function(msgId, commentId, direction) {
    const lockKey = `${msgId}_${commentId}`;
    if (reelCommentVoteLocks[lockKey]) return;
    reelCommentVoteLocks[lockKey] = true;
    const voteKey = `commentvote_${msgId}_${commentId}`;
    const previous = localStorage.getItem(voteKey);
    const ref = db.collection('messages').doc(msgId).collection('comments').doc(commentId);
    db.runTransaction(async transaction => {
      const snap = await transaction.get(ref);
      if (!snap.exists) throw new Error('COMMENT_NOT_FOUND');
      const data = snap.data() || {};
      let up = Number(data.votesUp ?? data.likes ?? 0);
      let down = Number(data.votesDown || 0);
      if (previous === direction) {
        if (direction === 'up') up = Math.max(0, up - 1); else down = Math.max(0, down - 1);
      } else {
        if (previous === 'up') up = Math.max(0, up - 1);
        if (previous === 'down') down = Math.max(0, down - 1);
        if (direction === 'up') up++; else down++;
      }
      transaction.update(ref, { votesUp: up, votesDown: down });
      return { up, down };
    }).then(() => {
      if (previous === direction) localStorage.removeItem(voteKey);
      else localStorage.setItem(voteKey, direction);
    }).catch(err => {
      console.error('Ошибка оценки комментария:', err);
      showToast('Не удалось оценить комментарий', 'error');
    }).finally(() => { reelCommentVoteLocks[lockKey] = false; });
  };
  window.toggleReelCommentSort = function(msgId) {
    reelCommentSortModes[msgId] = reelCommentSortModes[msgId] === 'rating' ? 'newest' : 'rating';
    const btn = document.getElementById(`reelCommentSort_${msgId}`);
    if (btn) btn.textContent = reelCommentSortModes[msgId] === 'rating' ? '⇅ По рейтингу' : '◷ Сначала новые';
    listenReelComments(msgId);
  };

  function listenReelComments(msgId) {
    const commentsListContainer = document.getElementById(`reelCommentsList_${msgId}`);
    const commentTitle = document.getElementById(`reel_comment_title_${msgId}`);
    if (!reelCommentSortModes[msgId]) reelCommentSortModes[msgId] = 'rating';
    if (reelCommentUnsubscribers[msgId]) reelCommentUnsubscribers[msgId]();

    reelCommentUnsubscribers[msgId] = db.collection('messages').doc(msgId).collection('comments').orderBy('createdAt', 'desc').onSnapshot(snapshot => {
      if (!commentsListContainer) return;
      commentsListContainer.innerHTML = '';

      if (commentTitle) {
        const n = snapshot.size;
        const mod10 = n % 10, mod100 = n % 100;
        const word = mod10 === 1 && mod100 !== 11 ? 'комментарий' : (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? 'комментария' : 'комментариев');
        commentTitle.textContent = `${n} ${word}`;
      }

      const cachedPost = currentMessagesList.find(m => m.id === msgId);
      if (cachedPost) cachedPost.commentCount = snapshot.size;
      if (snapshot.empty) {
        commentsListContainer.innerHTML = `<div style="color: var(--muted); font-size: 12.5px; text-align: center; padding: 12px;">Пока нет комментариев. Будьте первыми!</div>`;
        return;
      }

      let commentDocs = snapshot.docs.slice();
      if (reelCommentSortModes[msgId] === 'rating') commentDocs.sort((a, b) => { const x = a.data() || {}, y = b.data() || {}; return (Number(y.votesUp ?? y.likes ?? 0) - Number(y.votesDown || 0)) - (Number(x.votesUp ?? x.likes ?? 0) - Number(x.votesDown || 0)); });
      // Ответы идут сразу под своим комментарием
      const ids = new Set(commentDocs.map(d => d.id));
      const isRoot = d => !d.data().parentId || !ids.has(d.data().parentId);
      const stamp = d => d.data().localTime || 0;
      commentDocs = commentDocs.filter(isRoot).flatMap(root => [root,
        ...commentDocs.filter(d => !isRoot(d) && d.data().parentId === root.id).sort((a, b) => stamp(a) - stamp(b))]);

      commentDocs.forEach(doc => {
        const c = doc.data();
        const timeInfo = formatMessageTime(c.createdAt, c.localTime);
        const item = document.createElement('div');
        item.className = 'reel-comment-item';

        let cAvatar = c.avatarUrl ? `<img src="${escapeHtml(c.avatarUrl)}">` : (c.author || 'A')[0].toUpperCase();
        const cUserId = escapeHtml(c.userId || '');
        const cAuthorName = escapeHtml(c.author || 'Аноним');
        const cAvatarUrl = escapeHtml(c.avatarUrl || '');
        const commentId = escapeHtml(doc.id);

        if (!isRoot(doc)) item.classList.add('nx-reply');
        item.innerHTML = `
          <div class="reel-avatar ${premiumUsersMap[c.userId] && premiumUsersMap[c.userId].subTier === 'premium' ? 'avatar-frame-premium' : (premiumUsersMap[c.userId] && premiumUsersMap[c.userId].subTier === 'lite' ? 'avatar-frame-lite' : '')}" style="width: 34px; height: 34px; font-size: 13px; cursor: pointer;" onclick="openUserProfile('${cUserId}', '${cAuthorName}', '${cAvatarUrl}')" title="Посмотреть профиль">${cAvatar}</div>
          <div class="reel-comment-content">
            <div class="reel-comment-meta">
              <span class="reel-comment-author" ${getUserNameStyle(c.userId)} onclick="openUserProfile('${cUserId}', '${cAuthorName}', '${cAvatarUrl}')" title="Посмотреть профиль">${cAuthorName}</span>${getUserBadgeHTML(c.userId)}
              <span class="reel-comment-time">${timeInfo.display}</span>
            </div>
            <div class="reel-comment-text">${richText(c.text)}</div>
            <div class="reel-comment-actions">
              <button class="reel-vote-btn ${localStorage.getItem(`commentvote_${msgId}_${doc.id}`) === 'up' ? 'active' : ''}" onclick="handleReelCommentVote('${msgId}', '${commentId}', 'up')" title="Нравится комментарию">↑ <span>${Number(c.votesUp ?? c.likes ?? 0) - Number(c.votesDown || 0)}</span></button>
              <button class="reel-vote-btn ${localStorage.getItem(`commentvote_${msgId}_${doc.id}`) === 'down' ? 'active' : ''}" onclick="handleReelCommentVote('${msgId}', '${commentId}', 'down')" title="Не нравится комментарию">↓</button>
              <button class="reel-reply-btn" onclick="replyToComment('${msgId}', '${escapeHtml(c.author)}', '${escapeHtml(c.parentId || doc.id)}', '${cUserId}')">Ответить</button>
              ${isAdmin() ? `<button class="reel-reply-btn" style="color: var(--danger);" onclick="deleteReelComment('${msgId}', '${commentId}', event)" title="Удалить комментарий (админ)">Удалить</button>` : ''}
            </div>
          </div>
        `;
        commentsListContainer.appendChild(item);
      });
    });
  }

  // Открыть/закрыть попап эмодзи ДЛЯ ПОЛЯ КОММЕНТАРИЯ (не реакция на пост!)
  window.toggleCommentEmojiPicker = function(msgId, event) {
    if (event) event.stopPropagation();
    document.querySelectorAll('.comment-emoji-popup').forEach(p => {
      if (p.id !== `commentPicker_${msgId}`) p.classList.remove('show');
    });
    const picker = document.getElementById(`commentPicker_${msgId}`);
    if (picker) picker.classList.toggle('show');
  };

  // Вставить эмодзи/стикер в текст комментария в позицию курсора (или в конец)
  window.insertCommentEmoji = function(msgId, emoji) {
    const input = document.getElementById(`reelInput_${msgId}`);
    if (!input) return;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    input.value = input.value.slice(0, start) + emoji + input.value.slice(end);
    const newPos = start + emoji.length;
    input.focus();
    input.setSelectionRange(newPos, newPos);
    handleReelInputState(msgId);
    const picker = document.getElementById(`commentPicker_${msgId}`);
    if (picker) picker.classList.remove('show');
  };

  // Закрывать попап эмодзи комментария при клике вне его
  document.addEventListener('click', function(event) {
    if (!event.target.closest('.comment-emoji-picker-container')) {
      document.querySelectorAll('.comment-emoji-popup').forEach(p => p.classList.remove('show'));
    }
  });

  // Эмодзи в описании нового поста (форма "Создать пост")
  window.toggleNewPostEmojiPicker = function(event) {
    if (event) event.stopPropagation();
    document.querySelectorAll('.comment-emoji-popup').forEach(p => {
      if (p.id !== 'newPostEmojiPicker') p.classList.remove('show');
    });
    const picker = document.getElementById('newPostEmojiPicker');
    if (picker) picker.classList.toggle('show');
  };

  window.insertNewPostEmoji = function(emoji) {
    const textarea = document.getElementById('newPostDesc');
    if (!textarea) return;
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? textarea.value.length;
    textarea.value = textarea.value.slice(0, start) + emoji + textarea.value.slice(end);
    const newPos = start + emoji.length;
    textarea.focus();
    textarea.setSelectionRange(newPos, newPos);
    const picker = document.getElementById('newPostEmojiPicker');
    if (picker) picker.classList.remove('show');
  };

  // Ответить на комментарий
  var nxReplyTo = {};
  function replyToComment(msgId, authorName, parentId, userId) {
    nxReplyTo[msgId] = { parentId, userId, name: authorName };
    const input = document.getElementById(`reelInput_${msgId}`);
    if (input) {
      input.value = `@${authorName}, `;
      input.focus();
      handleReelInputState(msgId);
    }
  }

  // Отправить новый комментарий к посту
  function submitReelComment(msgId) {
    if (blockedByRestriction('comments', 'Комментирование')) return;
    const input = document.getElementById(`reelInput_${msgId}`);
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    if (window.Stickers && !window.Stickers.checkText(text)) return;

    const currentUser = auth.currentUser;
    const authorName = currentUserProfile ? currentUserProfile.username : (currentUser ? (currentUser.displayName || 'User') : ('guest_' + Math.floor(Math.random() * 900 + 100)));
    const userAvatarUrl = currentUserProfile ? currentUserProfile.avatarUrl : '';

    const reply = nxReplyTo[msgId] && text.startsWith(`@${nxReplyTo[msgId].name}`) ? nxReplyTo[msgId] : null;

    db.collection('messages').doc(msgId).collection('comments').add({
      ...(reply ? { parentId: reply.parentId } : {}),
      author: authorName,
      avatarUrl: userAvatarUrl,
      userId: currentUser ? currentUser.uid : '',
      text: text,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      localTime: Date.now(),
      likes: 1
    }).then(() => {
      input.value = '';
      handleReelInputState(msgId);
      showToast('Комментарий успешно опубликован!');
      addMyComment(msgId, text);
      if (typeof currentProfileTab !== 'undefined' && currentProfileTab === 'comments') renderCurrentProfilePosts();
      delete nxReplyTo[msgId];
      if (reply && reply.userId) sendPersonalNotification(reply.userId, 'reply', 'Ответ на комментарий', `${authorName} ответил(а) вам`);
      const msg = currentMessagesList.find(m => m.id === msgId);
      if (msg && msg.userId && (!reply || reply.userId !== msg.userId) && (!currentUser || msg.userId !== currentUser.uid)) {
        sendPersonalNotification(msg.userId, 'comment', 'Новый комментарий', `${authorName} прокомментировал(а) ваш пост: «${(() => { const t = window.Stickers ? window.Stickers.toPlain(text) : text; return t.length > 60 ? t.slice(0, 60).trim() + '…' : t; })()}»`);
      }
    }).catch(err => {
      console.error(err);
      showToast('Ошибка отправки комментария', 'error');
    });
  }

  // Скачать медиафайл поста
  function downloadPostMedia(msgId) {
    const msg = currentMessagesList.find(m => m.id === msgId);
    if (!msg || !msg.image) {
      showToast('У этого поста нет медиафайла для скачивания!', 'error');
      return;
    }
    if (msg.isExternalLink) {
      window.open(msg.image, '_blank', 'noopener');
      return;
    }
    const a = document.createElement('a');
    a.href = msg.image;
    a.download = `file_${msgId}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast('Загрузка файла начата...');
  }

  // Ссылка на пост (открывает пост напрямую, в том числе опубликованный «только по ссылке»)
  function getPostLink(msgId) {
    return window.location.origin + window.location.pathname + `#post_${msgId}`;
  }

  // Копирование текста в буфер обмена, с запасным вариантом для http / старых браузеров
  function copyTextToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise((resolve, reject) => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        ok ? resolve() : reject(new Error('copy failed'));
      } catch (e) { reject(e); }
    });
  }

  // Скопировать ссылку на пост в буфер обмена
  function copyPostLink(msgId) {
    const link = getPostLink(msgId);
    copyTextToClipboard(link).then(() => {
      showToast('Ссылка на пост скопирована в буфер обмена!');
    }).catch(() => {
      window.prompt('Скопируйте ссылку на пост:', link);
    });
  }

  // Открыть пост по ссылке вида #post_<id> (в том числе пост «только по ссылке»)
  let deepLinkDoneFor = null;
  function tryOpenDeepLinkPost() {
    const m = (window.location.hash || '').match(/^#post_([A-Za-z0-9_-]+)$/);
    if (!m) return;
    const id = m[1];
    if (deepLinkDoneFor === id) return;
    deepLinkDoneFor = id;
    const post = currentMessagesList.find(x => x.id === id);
    if (!post) {
      db.collection('messages').doc(id).get().then(doc => {
        if (!doc.exists || (doc.data().hidden && !isAdmin())) { showToast('Пост не найден или был удалён', 'error'); return; }
        nxExtraPosts.set(id, { id, ...doc.data() });
        deepLinkDoneFor = null;
        nxRefreshMessages();
      }).catch(() => showToast('Не удалось открыть пост', 'error'));
      return;
    }
    switchTab('photos');
    openViewPostModal(id);
  }
  window.addEventListener('hashchange', () => { deepLinkDoneFor = null; tryOpenDeepLinkPost(); });

  // Закрыть модалку просмотра поста
  function closeViewPostModal() {
    viewPostModal.classList.remove('show');
    clearAlbumHintTimers();
    // Возвращаем фон и точную позицию прокрутки после закрытия просмотра поста.
    unlockNexoraPageScroll();
    // При выходе с поста цензура 18+ снова включается — раскрытие контента
    // действует только пока пользователь находится внутри просмотра поста.
    window.revealedNsfwIds = new Set();
    window.albumHintShownIds = new Set();
    renderPhotosGrid();
  }

  // Установить тип доступа к новому посту (публичный / по ссылке)
  function setAccessType(mode) {
    newPostAccessMode = mode;
    const pubBtn = document.getElementById('accessPubBtn');
    const linkBtn = document.getElementById('accessLinkBtn');
    const hint = document.getElementById('accessHint');
    if (hint) hint.textContent = mode === 'link'
      ? 'Пост не попадёт в ленту, профиль и поиск. Открыть его смогут только те, у кого есть ссылка — вы получите её сразу после публикации.'
      : 'Пост появится в общей ленте.';
    if (mode === 'pub') {
      pubBtn.classList.add('selected');
      linkBtn.classList.remove('selected');
    } else {
      linkBtn.classList.add('selected');
      pubBtn.classList.remove('selected');
    }
  }

  // Открыть системный диалог выбора файла для нового поста
  function triggerNewPostFileInput() {
    document.getElementById('newPostFileInput').click();
  }

  // Массив base64/ссылок для альбома (несколько фото к одному посту)
  window.newPostImages = window.newPostImages || [];
  // Флаг 18+ для нового поста
  window.newPostIsNSFW = window.newPostIsNSFW || false;

  // Переключить флаг 18+ для нового поста
  function toggleNsfwFlag() {
    window.newPostIsNSFW = !window.newPostIsNSFW;
    const btn = document.getElementById('nsfwToggleBtn');
    if (btn) {
      btn.classList.toggle('selected', window.newPostIsNSFW);
      btn.setAttribute('aria-checked', window.newPostIsNSFW ? 'true' : 'false');
    }
  }

  // Обновить индикатор количества выбранных файлов для нового поста
  function updateNewPostSubmitState() {
    const btn = document.getElementById('newPostSubmitBtn');
    if (!btn) return;
    const hasFile = !!newPostFileBase64;
    btn.textContent = hasFile ? 'Опубликовать' : 'Добавьте файл';
    btn.classList.toggle('is-empty', !hasFile);
  }

  function updateNewPostFileIndicator() {
    updateNewPostSubmitState();
    const indicator = document.getElementById('newPostFileIndicator');
    if (!indicator) return;
    const imgs = window.newPostImages || [];
    if (imgs.length === 0) {
      indicator.style.display = 'none';
      indicator.innerHTML = '';
      return;
    }
    const names = window.newPostFileNames || [];
    const chips = imgs.map((src, i) => {
      const label = newPostIsExternalLink ? src : (names[i] || ('Файл ' + (i + 1)));
      return `<div class="np-file-chip">
        <span class="np-file-chip-name" title="${escapeHtml(label)}">✓ ${escapeHtml(label)}</span>
        <button type="button" class="np-file-chip-x" title="Убрать файл" aria-label="Убрать файл" onclick="removeNewPostFile(event, ${i})">✕</button>
      </div>`;
    }).join('');
    const clearAll = imgs.length > 1
      ? `<button type="button" class="np-file-clear-all" onclick="clearNewPostFiles(event)">Убрать все (${imgs.length})</button>`
      : '';
    indicator.innerHTML = chips + clearAll;
    indicator.onclick = e => e.stopPropagation(); // клики по списку файлов не открывают диалог выбора
    indicator.style.display = 'flex';
  }

  // Убрать один прикреплённый файл из нового поста
  window.removeNewPostFile = function (ev, index) {
    if (ev) { ev.stopPropagation(); ev.preventDefault(); }
    const imgs = window.newPostImages || [];
    if (index < 0 || index >= imgs.length) return;
    imgs.splice(index, 1);
    if (window.newPostFileNames) window.newPostFileNames.splice(index, 1);
    newPostFileBase64 = imgs[0] || null;
    if (imgs.length === 0) newPostIsExternalLink = false;
    const input = document.getElementById('newPostFileInput');
    if (input) input.value = '';
    updateNewPostFileIndicator();
    showToast('Файл убран из поста');
  };

  // Убрать все прикреплённые файлы
  window.clearNewPostFiles = function (ev) {
    if (ev) { ev.stopPropagation(); ev.preventDefault(); }
    window.newPostImages = [];
    window.newPostFileNames = [];
    newPostFileBase64 = null;
    newPostIsExternalLink = false;
    const input = document.getElementById('newPostFileInput');
    if (input) input.value = '';
    updateNewPostFileIndicator();
    showToast('Все файлы убраны из поста');
  };

  // Общая логика обработки выбранного файла (используется и для клика, и для drag-n-drop)
  async function processNewPostFile(file, inputEl) {
    if (!file) return;
    const MAX_SIZE = 1 * 1024 * 1024;

    const picture = /^image\/(jpeg|png|webp|bmp)$/.test(file.type) && file.size <= 25 * 1024 * 1024
      ? await nxCompressImage(file, 1600) : null;
    // Документ Firestore не больше 1 МБ, поэтому считаем все файлы поста вместе
    const used = window.newPostImages.reduce((sum, s) => sum + s.length, 0);
    const added = picture ? picture.length : Math.ceil(file.size * 4 / 3);
    if ((!picture && file.size > MAX_SIZE) || used + added > 900 * 1024) {
      if (inputEl) inputEl.value = '';
      openLinkUploadModal();
      return;
    }

    const attach = (dataUrl) => {
      window.newPostImages.push(dataUrl);
      window.newPostFileNames = window.newPostFileNames || [];
      window.newPostFileNames.push(file.name || '');
      newPostFileBase64 = window.newPostImages[0];
      newPostIsExternalLink = false;
      updateNewPostFileIndicator();
      showToast('Медиафайл успешно прикреплен!');
    };
    if (picture) { attach(picture); return; }
    const reader = new FileReader();
    reader.onload = e => attach(e.target.result);
    reader.readAsDataURL(file);
  }

  // Обработать выбор файла(ов) для нового поста (через системный диалог) — поддерживает альбом из нескольких фото
  function handleNewPostFileSelect(event) {
    const files = Array.from(event.target.files || []);
    files.forEach(file => processNewPostFile(file, event.target));
    // сбрасываем значение, чтобы тот же файл можно было выбрать повторно после удаления
    event.target.value = '';
  }

  // Перетаскивание файла в зону загрузки (drag-n-drop)
  function handleNewPostDragOver(event) {
    event.preventDefault();
    event.stopPropagation();
    const zone = document.getElementById('dropZone');
    if (zone) zone.classList.add('dropzone-dragover');
  }

  // Курсор покинул зону загрузки — убрать подсветку drag-n-drop
  function handleNewPostDragLeave(event) {
    event.preventDefault();
    event.stopPropagation();
    const zone = document.getElementById('dropZone');
    if (zone) zone.classList.remove('dropzone-dragover');
  }

  // Файл(ы) отпущены в зону загрузки — обработать каждый как выбранный файл
  function handleNewPostFileDrop(event) {
    event.preventDefault();
    event.stopPropagation();
    const zone = document.getElementById('dropZone');
    if (zone) zone.classList.remove('dropzone-dragover');
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    processNewPostFile(file);
  }

  // Открыть модалку загрузки медиа по ссылке
  function openLinkUploadModal() {
    document.getElementById('linkUploadInput').value = '';
    document.getElementById('linkUploadModal').classList.add('show');
  }

  // Закрыть модалку загрузки медиа по ссылке
  function closeLinkUploadModal() {
    document.getElementById('linkUploadModal').classList.remove('show');
  }

  // Подтвердить ссылку на медиа для нового поста
  function confirmMediaLink() {
    const link = document.getElementById('linkUploadInput').value.trim();
    if (!link) {
      showToast('Вставьте ссылку на файл', 'error');
      return;
    }
    try {
      new URL(link);
    } catch {
      showToast('Некорректная ссылка', 'error');
      return;
    }

    newPostFileBase64 = link;
    newPostIsExternalLink = true;
    window.newPostImages = [link];
    window.newPostFileNames = [];
    updateNewPostFileIndicator();
    closeLinkUploadModal();
    showToast('Ссылка на файл прикреплена!');
  }

  // Добавить ссылку на видео (TikTok / Twitch / YouTube / Telegram и т.д.) в новый пост
  function addNewPostVideoLink() {
    const input = document.getElementById('newPostLinkInput');
    if (!input) return;
    let link = input.value.trim();
    if (!link) {
      showToast('Вставьте ссылку на видео', 'error');
      return;
    }
    if (!/^https?:\/\//i.test(link)) link = 'https://' + link;
    let host = '';
    try {
      const u = new URL(link);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('bad protocol');
      host = u.hostname.replace(/^www\./, '');
      if (!host.includes('.')) throw new Error('bad host');
    } catch (e) {
      showToast('Некорректная ссылка', 'error');
      return;
    }

    newPostFileBase64 = link;
    newPostIsExternalLink = true;
    window.newPostImages = [link];
    window.newPostFileNames = [];
    input.value = '';
    updateNewPostFileIndicator();
    showToast('Ссылка на видео добавлена!');
  }

  // Выпадающее меню «Приложения» в шапке
  function toggleAppsMenu(ev) {
    if (ev) ev.stopPropagation();
    const m = document.getElementById('appsMenu');
    if (m) m.classList.toggle('open');
  }
  function closeAppsMenu() {
    const m = document.getElementById('appsMenu');
    if (m) m.classList.remove('open');
  }
  document.addEventListener('click', function (e) {
    const m = document.getElementById('appsMenu');
    if (m && !m.contains(e.target)) m.classList.remove('open');
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAppsMenu(); });

  // Заглушка для кнопок установки расширения, пока оно не готово
  function extensionComingSoon(storeName) {
    showToast('Расширение скоро появится в ' + storeName + '!');
  }

  // Переключение между обычной медиа-публикацией и отдельным текстовым редактором.
  window.openTextPostEditor = function () {
    const editor = document.getElementById('textPostEditor');
    const media = document.getElementById('mediaPostComposer');
    const entry = document.getElementById('textPostEntryBtn');
    if (!editor || !media) return;
    editor.hidden = false;
    media.hidden = true;
    if (entry) entry.hidden = true;
    const title = document.getElementById('textPostTitle');
    if (title) title.focus();
  };

  window.closeTextPostEditor = function () {
    const editor = document.getElementById('textPostEditor');
    const media = document.getElementById('mediaPostComposer');
    const entry = document.getElementById('textPostEntryBtn');
    if (editor) editor.hidden = true;
    if (media) media.hidden = false;
    if (entry) entry.hidden = false;
  };

  // Публикация текста использует ту же коллекцию messages, что и остальные посты.
  // isTextOnly гарантирует, что публикация распознаётся лентой как текстовая.
  window.submitTextPost = function () {
    if (blockedByRestriction('media', 'Публикация текстовых постов')) return;
    const user = auth.currentUser;
    if (!user || !currentUserProfile) {
      showToast('Чтобы публиковать посты, войдите в аккаунт', 'error');
      openLoginModal();
      return;
    }
    const titleEl = document.getElementById('textPostTitle');
    const bodyEl = document.getElementById('textPostBody');
    const title = (titleEl?.value || '').trim();
    const body = (bodyEl?.value || '').trim();
    if (!title) { showToast('Добавьте заголовок публикации', 'error'); titleEl?.focus(); return; }
    if (!body) { showToast('Напишите текст публикации', 'error'); bodyEl?.focus(); return; }
    if (title.length > 120 || body.length > 12000) { showToast('Превышен допустимый размер публикации', 'error'); return; }
    if (window.Stickers && !window.Stickers.checkText(title + '\n' + body)) return;

    const publishBtn = document.getElementById('textPostPublishBtn');
    if (publishBtn) publishBtn.disabled = true;
    showActionLoader('Публикация текста...');
    db.collection('messages').add({
      userId: user.uid,
      author: currentUserProfile.username || user.displayName || 'User',
      avatarUrl: currentUserProfile.avatarUrl || '',
      text: `**${title}**\n${body}`,
      image: null,
      images: [],
      isTextOnly: true,
      accessMode: 'pub',
      isNSFW: false,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      localTime: Date.now(),
      votesUp: 0,
      votesDown: 0,
      reactions: {},
      pinned: false
    }).then(() => {
      hideActionLoader();
      if (titleEl) titleEl.value = '';
      if (bodyEl) bodyEl.value = '';
      const counter = document.getElementById('textPostCharCount');
      if (counter) counter.textContent = '0 / 12000';
      if (publishBtn) publishBtn.disabled = false;
      closeTextPostEditor();
      showToast('Текстовый пост опубликован!');
      switchTab('photos');
    }).catch(err => {
      hideActionLoader();
      if (publishBtn) publishBtn.disabled = false;
      console.error('Ошибка публикации текстового поста:', err);
      showToast('Не удалось опубликовать текстовый пост', 'error');
    });
  };

  // Счётчик символов текстового редактора.
  document.addEventListener('input', function (event) {
    if (event.target && event.target.id === 'textPostBody') {
      const counter = document.getElementById('textPostCharCount');
      if (counter) counter.textContent = `${event.target.value.length} / 12000`;
    }
  });

  // Отправить новый пост на публикацию
  function submitNewPost() {
    if (blockedByRestriction('media', 'Публикация фото/видео/аудио')) return;
    const title = document.getElementById('newPostTitle').value.trim();
    const desc = document.getElementById('newPostDesc').value.trim();

    if (!title) {
      showToast('Заполните название публикации!', 'error');
      return;
    }
    if (window.Stickers && !window.Stickers.checkText(desc)) return;

    if (!newPostFileBase64) {
      showToast('В ленту можно публиковать только видео, фото и аудио файлы! Прикрепите файл.', 'error');
      return;
    }

    const currentUser = auth.currentUser;
    const authorName = currentUserProfile ? currentUserProfile.username : (currentUser ? (currentUser.displayName || 'User') : ('guest_' + Math.floor(Math.random() * 900 + 100)));
    const userAvatarUrl = currentUserProfile ? currentUserProfile.avatarUrl : '';
    const userIdVal = currentUser ? currentUser.uid : ('guest_' + Math.random());

    const fullText = `**${title}**\n${desc}`;

    showActionLoader('Публикация поста...');

    db.collection('messages').add({
      userId: userIdVal,
      author: authorName,
      avatarUrl: userAvatarUrl,
      text: fullText,
      image: newPostFileBase64,
      fileName: (window.newPostFileNames && window.newPostFileNames[0]) || '',
      images: window.newPostImages.length > 1 ? window.newPostImages.slice() : [],
      isNSFW: !!window.newPostIsNSFW,
      accessMode: newPostAccessMode,
      isExternalLink: newPostIsExternalLink,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      localTime: Date.now(),
      votesUp: 0,
      votesDown: 0,
      pinned: false
    }).then((docRef) => {
      hideActionLoader();
      const publishedAsLink = newPostAccessMode === 'link';
      document.getElementById('newPostTitle').value = '';
      document.getElementById('newPostDesc').value = '';
      newPostFileBase64 = null;
      newPostIsExternalLink = false;
      window.newPostImages = [];
      window.newPostFileNames = [];
      window.newPostIsNSFW = false;
      const nsfwBtn = document.getElementById('nsfwToggleBtn');
      if (nsfwBtn) { nsfwBtn.classList.remove('selected'); nsfwBtn.setAttribute('aria-checked', 'false'); }
      updateNewPostSubmitState();
      const ind = document.getElementById('newPostFileIndicator');
      if (ind) { ind.style.display = 'none'; ind.innerHTML = ''; }
      if (publishedAsLink && docRef && docRef.id) {
        switchTab('photos');
        openPostLinkModal(docRef.id);
      } else {
        showToast('Медиа-пост успешно опубликован в ленту!');
        switchTab('photos');
      }
    }).catch(err => {
      hideActionLoader();
      console.error(err);
      showToast('Ошибка публикации поста', 'error');
    });
  }

  // Открыть модалку входа
  function openLoginModal() {
    profileDropdown.classList.remove('show');
    loginModal.classList.add('show');
    mountTelegramAuthWidget('tgAuthWrapLogin');
  }
  // Закрыть модалку входа
  function closeLoginModal() { loginModal.classList.remove('show'); }

  // Открыть окно "нужна авторизация" для гостей — показывается вместо вкладки
  // "Создать пост" и вместо формы "Предложить видео", если пользователь не вошёл.
  // context: 'post' — попытка опубликовать пост, 'video' — попытка предложить видео.
  function openAuthRequiredModal(context) {
    const titleEl = document.getElementById('authRequiredTitle');
    const descEl = document.getElementById('authRequiredDesc');
    if (context === 'video') {
      if (titleEl) titleEl.textContent = 'Предложить видео';
      if (descEl) descEl.textContent = 'Чтобы предложить видео в ленту, необходимо авторизоваться!';
    } else {
      if (titleEl) titleEl.textContent = 'Загрузка файлов';
      if (descEl) descEl.textContent = 'Для загрузки файлов и публикации постов необходимо авторизоваться!';
    }
    profileDropdown.classList.remove('show');
    authRequiredModal.classList.add('show');
  }
  // Закрыть окно "нужна авторизация"
  function closeAuthRequiredModal() { authRequiredModal.classList.remove('show'); }
  // Открыть модалку регистрации
  function openRegisterModal() {
    profileDropdown.classList.remove('show');
    registerModal.classList.add('show');
    mountTelegramAuthWidget('tgAuthWrapRegister');
    regFormOpenedAt = Date.now(); // время открытия формы — используется антибот-проверкой (см. registerUser)
    const regUsernameEl = document.getElementById('regUsername');
    if (regUsernameEl && !regUsernameEl.value && tgUser) {
      regUsernameEl.value = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') || tgUser.username || '';
    }
  }
  // Закрыть модалку регистрации
  function closeRegisterModal() { registerModal.classList.remove('show'); }

  // Открыть модалку жалоб (для админов/модераторов)
  function openReportsModal() {
    profileDropdown.classList.remove('show');
    reportsModal.classList.add('show');
    fetchReports();
  }
  // Закрыть модалку жалоб
  function closeReportsModal() { reportsModal.classList.remove('show'); }

  // Открыть хаб админ-панели (единая кнопка со всеми инструментами админа)
  function openAdminPanelModal() {
    if (!isAdmin()) return;
    profileDropdown.classList.remove('show');
    adminPanelModal.classList.add('show');
  }
  function closeAdminPanelModal() { adminPanelModal.classList.remove('show'); } // Закрыть админ-панель

  // Открыть панель выдачи подписок
  function openSubsAdminModal() {
    if (!isAdmin()) return;
    subsAdminModal.classList.add('show');
    const resultsBox = document.getElementById('subAdminResults');
    if (resultsBox) resultsBox.innerHTML = '<div style="color: var(--muted); font-size: 12.5px; text-align:center; padding: 8px;">Введите никнейм или email для поиска</div>';
  }
  function closeSubsAdminModal() { subsAdminModal.classList.remove('show'); } // Закрыть панель выдачи подписок

  // Открыть панель банов и таймаутов
  function openBanAdminModal() {
    if (!isAdmin()) return;
    banAdminModal.classList.add('show');
    const resultsBox = document.getElementById('banAdminResults');
    if (resultsBox) resultsBox.innerHTML = '<div style="color: var(--muted); font-size: 12.5px; text-align:center; padding: 8px;">Введите никнейм или email для поиска</div>';
  }
  function closeBanAdminModal() { banAdminModal.classList.remove('show'); } // Закрыть панель банов и таймаутов

  // Открыть модалку топ-донатеров
  function openTopDonatorsModal() {
    profileDropdown.classList.remove('show');
    topDonatorsModal.classList.add('show');
    renderTopDonators();
  }
  // Закрыть модалку топ-донатеров
  function closeTopDonatorsModal() { topDonatorsModal.classList.remove('show'); }

  // Отрисовать список топ-донатеров
  function renderTopDonators() {
    const container = document.getElementById('topDonatorsListContainer');
    container.innerHTML = '<div style="color: var(--muted); text-align: center; padding: 20px;">Загрузка...</div>';

    db.collection('topDonators').get().then(snapshot => {
      if (snapshot.empty) {
        container.innerHTML = '<div style="color: var(--muted); text-align: center; padding: 20px;">Пока никто не в топе — станьте первым! 🚀</div>';
        return;
      }

      const totals = {};
      snapshot.forEach(doc => {
        const d = doc.data();
        const name = d.displayName || 'Аноним';
        totals[name] = (totals[name] || 0) + (Number(d.amount) || 0);
      });

      const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]);

      container.innerHTML = '';
      sorted.forEach(([name, total], index) => {
        const row = document.createElement('div');
        row.className = 'donator-row';
        row.innerHTML = `
          <div class="donator-rank">${index < 3 ? ['','',''][index] : (index + 1)}</div>
          <div class="donator-name">${escapeHtml(name)}</div>
          <div class="donator-amount">${total.toLocaleString('ru-RU')} ₽</div>
        `;
        container.appendChild(row);
      });
    }).catch(err => {
      console.error(err);
      container.innerHTML = '<div style="color: var(--danger); text-align: center; padding: 20px;">Ошибка загрузки топа</div>';
    });
  }


  // Открыть модалку редактирования профиля
  function openEditProfileModal() {
    profileDropdown.classList.remove('show');
    if (currentUserProfile) {
      document.getElementById('editAvatarUrl').value = currentUserProfile.avatarUrl || '';
      document.getElementById('editUsernameInput').value = currentUserProfile.username || '';
      document.getElementById('editBioInput').value = currentUserProfile.bio || '';
      document.getElementById('editTagsInput').value = currentUserProfile.tags || '';
      document.getElementById('editPhoneInput').value = currentUserProfile.phone || '';
      document.getElementById('editBirthdayInput').value = currentUserProfile.birthday || '';
      const handleEl = document.getElementById('epModalHandle');
      if (handleEl) handleEl.textContent = '@' + (currentUserProfile.username || 'профиль');
      setupNickColorPicker(currentUserProfile);
      setupProfileBadgePicker(currentUserProfile);
      setupNexoraProfileCustomization(currentUserProfile);
      loadPrivacySettingsUI();
    }
    switchEditProfileTab('main');
    updateEditAvatarPreview();
    editProfileModal.classList.add('show');
    lockNexoraPageScroll();
  }

  // Обновить превью аватарки в модалке редактирования профиля
  function updateEditAvatarPreview() {
    const box = document.getElementById('editAvatarPreviewBox');
    if (!box) return;
    const url = document.getElementById('editAvatarUrl').value.trim();
    const placeholderHtml = `<span class="ep-avatar-placeholder"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span>`;
    box.innerHTML = url ? `<img src="${escapeHtml(url)}" alt="Avatar" onerror="avatarImgFallback(this)">` : placeholderHtml;
  }

  // Переключить вкладку в модалке редактирования профиля
  function switchEditProfileTab(tab) {
    const tabMain = document.getElementById('epTabMain');
    const tabPrivacy = document.getElementById('epTabPrivacy');
    const paneMain = document.getElementById('epPaneMain');
    const panePrivacy = document.getElementById('epPanePrivacy');
    if (!tabMain || !tabPrivacy || !paneMain || !panePrivacy) return;
    const isMain = tab === 'main';
    tabMain.classList.toggle('active', isMain);
    tabPrivacy.classList.toggle('active', !isMain);
    paneMain.style.display = isMain ? 'block' : 'none';
    panePrivacy.style.display = isMain ? 'none' : 'block';
  }

  // Настроить выбор цвета никнейма в редакторе профиля
  function setupNickColorPicker(profile) {
    const section = document.getElementById('nickColorSection');
    const swatchesBox = document.getElementById('nickColorSwatches');
    const customInput = document.getElementById('nickColorCustomInput');
    const hint = document.getElementById('nickColorPlanHint');
    const isActive = profile.subTier && profile.subExpiresAt && profile.subExpiresAt > Date.now();
    if (!isActive) {
      section.style.display = 'none';
      return;
    }
    section.style.display = 'block';
    const isPremium = profile.subTier === 'premium';
    hint.textContent = isPremium ? '(Premium — любой цвет/градиент)' : '(Lite — выбор из 3 цветов)';
    const presets = ['#3b82f6', '#22c55e', '#f472b6'];
    swatchesBox.innerHTML = presets.map(c =>
      `<button type="button" class="sub-color-swatch ${profile.nickColor === c ? 'active' : ''}" style="background:${c};" onclick="pickNickColor('${c}')"></button>`
    ).join('');
    customInput.style.display = isPremium ? 'block' : 'none';
    customInput.value = (profile.nickColor && !presets.includes(profile.nickColor)) ? profile.nickColor : '';
  }

  window.pickNickColor = function(color) {
    document.querySelectorAll('#nickColorSwatches .sub-color-swatch').forEach(b => b.classList.remove('active'));
    event.target.classList.add('active');
    document.getElementById('nickColorCustomInput').value = '';
    document.getElementById('nickColorCustomInput').dataset.picked = color;
  };
  // Закрыть модалку редактирования профиля
  function closeEditProfileModal() { editProfileModal.classList.remove('show'); unlockNexoraPageScroll(); }

  /* ===== ВЫБОР ЗНАЧКА ПРОФИЛЯ В РЕДАКТОРЕ ===== */
  window.pendingActiveBadge = null; // null — значок не менялся
  function setupProfileBadgePicker(profile) {
    const section = document.getElementById('profileBadgeSection');
    const box = document.getElementById('profileBadgePicker');
    if (!section || !box) return;
    window.pendingActiveBadge = null;
    const owned = ((profile && profile.badges) || []).filter(id => PROFILE_BADGES[id]);
    if (!owned.length) { section.style.display = 'none'; box.innerHTML = ''; return; }
    section.style.display = 'block';
    const active = profile.activeBadge || '';
    box.innerHTML =
      `<button type="button" class="pb-opt ${active ? '' : 'active'}" data-badge="" title="Без значка" onclick="pickProfileBadge('')">✕</button>` +
      owned.map(id => `<button type="button" class="pb-opt ${active === id ? 'active' : ''}" data-badge="${id}" title="${PROFILE_BADGES[id].name}" onclick="pickProfileBadge('${id}')"><img src="${PROFILE_BADGES[id].img}" alt="${PROFILE_BADGES[id].name}" width="32" height="32"></button>`).join('');
  }
  window.pickProfileBadge = function (id) {
    window.pendingActiveBadge = id;
    document.querySelectorAll('#profileBadgePicker .pb-opt').forEach(b => b.classList.toggle('active', b.dataset.badge === id));
  };

  /* ===== ПАСХАЛКА: ЛАРГО ПОСЛЕ НАЖАТИЯ НА КРЕСТИК В РЕДАКТОРЕ ПРОФИЛЯ ===== */
  const LARGO_BADGE_ID = 'dota2';   // какой значок выдаёт Ларго
  let largoEggEl = null, largoBusy = false, largoParticles = [], largoRaf = 0;

  function preloadLargoEgg() {
    ['characters/largo.webp', PROFILE_BADGES[LARGO_BADGE_ID].img].forEach(src => { const i = new Image(); i.src = src; });
  }

  function startLargoEgg() {
    if (largoEggEl) return;
    preloadLargoEgg();
    largoBusy = false;
    const el = document.createElement('div');
    el.className = 'largo-egg';
    el.innerHTML = `
      <canvas class="largo-canvas"></canvas>
      <div class="largo-stage">
        <img class="largo-img pop" src="characters/largo.webp" alt="" draggable="false">
        <div class="largo-msg"></div>
      </div>`;
    document.body.appendChild(el);
    largoEggEl = el;
    // клик мимо картинки закрывает пасхалку
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.classList.contains('largo-stage')) closeLargoEgg();
    });
    el.querySelector('.largo-img').addEventListener('click', onLargoClick);
    requestAnimationFrame(() => el.classList.add('show'));
    largoPixelBurst(380);
  }

  function closeLargoEgg() {
    const el = largoEggEl;
    if (!el) return;
    largoEggEl = null;
    largoParticles = [];
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLargoEgg(); });

  // Конфетти из квадратиков: взрыв из центра экрана
  function largoPixelBurst(count) {
    const cv = largoEggEl && largoEggEl.querySelector('.largo-canvas');
    if (!cv) return;
    const dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(window.innerWidth * dpr)) {
      cv.width = Math.round(window.innerWidth * dpr);
      cv.height = Math.round(window.innerHeight * dpr);
    }
    const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    const colors = ['#f3f4f6', '#9ca3af', '#6b7280', '#3b82f6', '#f59e0b', '#ef4444', '#22c55e', '#a855f7', '#ec4899'];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = 3 + Math.random() * 14;
      largoParticles.push({
        x: cx + (Math.random() - 0.5) * 50, y: cy + (Math.random() - 0.5) * 50,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 2,
        s: 3 + Math.floor(Math.random() * 6),
        c: colors[Math.floor(Math.random() * colors.length)],
        life: 0, max: 90 + Math.random() * 90
      });
    }
    if (!largoRaf) largoRaf = requestAnimationFrame(largoTick);
  }

  function largoTick() {
    const cv = largoEggEl && largoEggEl.querySelector('.largo-canvas');
    if (!cv) { largoParticles = []; largoRaf = 0; return; }
    const ctx = cv.getContext('2d');
    const dpr = cv.width / window.innerWidth;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    largoParticles = largoParticles.filter(p => p.life < p.max);
    for (const p of largoParticles) {
      p.life++;
      p.vx *= 0.965; p.vy = p.vy * 0.965 + 0.12;
      p.x += p.vx; p.y += p.vy;
      ctx.globalAlpha = Math.min(1, (p.max - p.life) / 40);
      ctx.fillStyle = p.c;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
    }
    ctx.globalAlpha = 1;
    largoRaf = largoParticles.length ? requestAnimationFrame(largoTick) : 0;
  }

  function showLargoMessage(html) {
    const msg = largoEggEl && largoEggEl.querySelector('.largo-msg');
    if (!msg) return;
    msg.innerHTML = html;
    msg.classList.add('show');
  }

  // Клик по Ларго: крутится, потом выдаёт значок (или говорит, что он уже есть)
  function onLargoClick(e) {
    e.stopPropagation();
    if (largoBusy || !largoEggEl) return;
    largoBusy = true;
    const img = largoEggEl.querySelector('.largo-img');
    const msg = largoEggEl.querySelector('.largo-msg');
    if (msg) msg.classList.remove('show');
    img.classList.remove('pop', 'spin');
    void img.offsetWidth; // перезапуск анимации
    img.classList.add('spin');
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      img.classList.remove('spin');
      onLargoSpinEnd();
    };
    img.addEventListener('animationend', (ev) => { if (ev.animationName === 'largo-spin') finish(); });
    setTimeout(finish, 700); // запасной вариант, если анимации отключены в системе
  }

  function onLargoSpinEnd() {
    const uid = auth.currentUser && auth.currentUser.uid;
    if (!largoEggEl) return;
    if (!uid) {
      showLargoMessage('Войдите в аккаунт, чтобы получить значок. <a href="#" class="largo-link" onclick="largoLogin(event)">Войти</a>');
      largoBusy = false;
      return;
    }
    const profile = currentUserProfile || {};
    if ((profile.badges || []).includes(LARGO_BADGE_ID)) {
      const link = profile.activeBadge === LARGO_BADGE_ID
        ? ''
        : ' <a href="#" class="largo-link" onclick="enableLargoBadge(event)">Включить в профиле</a>';
      showLargoMessage('Вы уже получили значок.' + link);
      largoBusy = false;
      return;
    }
    db.collection('users').doc(uid).set({
      badges: firebase.firestore.FieldValue.arrayUnion(LARGO_BADGE_ID)
    }, { merge: true }).then(() => {
      if (!currentUserProfile) currentUserProfile = {};
      currentUserProfile.badges = (currentUserProfile.badges || []).concat(LARGO_BADGE_ID);
      if (!largoEggEl) return;
      largoPixelBurst(340);
      const b = PROFILE_BADGES[LARGO_BADGE_ID];
      largoEggEl.querySelector('.largo-stage').innerHTML =
        `<img class="largo-gift-img" src="${b.img}" alt="${b.name}" draggable="false">` +
        `<div class="largo-msg show">Вы получили значок «${b.name}». <a href="#" class="largo-link" onclick="enableLargoBadge(event)">Включить в профиле</a></div>`;
    }).catch(err => {
      console.error(err);
      showToast('Не удалось сохранить значок', 'error');
      largoBusy = false;
    });
  }

  // Ссылка «Войти» для гостей
  window.largoLogin = function (ev) {
    if (ev) { ev.preventDefault(); ev.stopPropagation(); }
    closeLargoEgg();
    openLoginModal();
  };

  // Ссылка «Включить в профиле»: ставит значок рядом с ником
  window.enableLargoBadge = function (ev) {
    if (ev) { ev.preventDefault(); ev.stopPropagation(); }
    const uid = auth.currentUser && auth.currentUser.uid;
    if (!uid) return;
    db.collection('users').doc(uid).set({ activeBadge: LARGO_BADGE_ID }, { merge: true }).then(() => {
      if (!currentUserProfile) currentUserProfile = {};
      currentUserProfile.activeBadge = LARGO_BADGE_ID;
      showToast('Значок включён в профиле!');
      closeLargoEgg();
    }).catch(err => {
      console.error(err);
      showToast('Не удалось включить значок', 'error');
    });
  };

  // Открыть модалку редактирования профиля из другой модалки
  // (страница профиля остаётся видна и просто размывается под оверлеем модалки —
  // раньше здесь вызывался closeUserProfileModal(), который переключал вкладку
  // на главную и "выкидывал" пользователя со страницы профиля)
  function openEditProfileModalFromModal() {
    openEditProfileModal();
  }

  // Открыть системный диалог выбора файла аватара
  function triggerLocalAvatarUpload() {
    document.getElementById('localAvatarFileInput').click();
  }

  // Обработать выбор локального файла аватара
  function handleLocalAvatarFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    const isGif = file.type === 'image/gif';
    const isPremiumUser = currentUserProfile && currentUserProfile.subTier === 'premium' && currentUserProfile.subExpiresAt && currentUserProfile.subExpiresAt > Date.now();
    if (isGif && !isPremiumUser) {
      showToast('GIF-аватарки доступны только по подписке Premium 👑', 'error');
      event.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('Файл слишком большой! Максимальный размер 2 МБ.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = async function(e) {
      const base64Url = (!isGif && await nxCompressImage(file, 320)) || e.target.result;
      document.getElementById('editAvatarUrl').value = base64Url;
      updateEditAvatarPreview();
      const avatarBox = document.getElementById('modalUserAvatar');
      if (avatarBox) {
        avatarBox.innerHTML = `<img src="${base64Url}" alt="Avatar" onerror="avatarImgFallback(this)">`;
      }
      showToast('Фото успешно загружено из галереи!');
    };
    reader.readAsDataURL(file);
  }

  let activeViewingUserId = null;
  let activeViewingUserName = null;

  // Открыть модалку профиля другого пользователя
  function openUserProfile(userId, fallbackName, fallbackAvatar) {
    // Закрываем открытую карточку поста (иначе она перекрывает страницу профиля)
    if (viewPostModal && viewPostModal.classList.contains('show')) {
      viewPostModal.classList.remove('show');
      unlockNexoraPageScroll();
    }
    activeViewingUserId = userId;
    activeViewingUserName = fallbackName;
    const avatarBox = document.getElementById('modalUserAvatar');
    const nxProfileCard = document.getElementById('nxProfileCard');
    const nxProfileCover = document.getElementById('nxProfileCover');
    if (nxProfileCard) nxProfileCard.dataset.nxTheme = 'default';
    if (nxProfileCover) { nxProfileCover.style.display = 'none'; nxProfileCover.style.backgroundImage = 'none'; }
    const nameEl = document.getElementById('modalUserName');
    const bioEl = document.getElementById('modalUserBio');
    const phoneEl = document.getElementById('modalUserPhone');
    const birthdayEl = document.getElementById('modalUserBirthday');
    const regDateEl = document.getElementById('modalUserRegDate');
    const handleEl = document.getElementById('modalUserHandle');
    const msgsContainer = document.getElementById('modalUserMessages');
    const blockBtn = document.getElementById('modalBlockUserBtn');
    const friendBtn = document.getElementById('modalFriendActionBtn');
    const editBtnProfile = document.getElementById('modalAvatarEditBtn');

    const phoneBlock = document.getElementById('tgPhoneBlock');
    const bioBlock = document.getElementById('tgBioBlock');
    const birthdayBlock = document.getElementById('tgBirthdayBlock');

    nameEl.textContent = fallbackName || 'Пользователь';
    handleEl.textContent = '@' + (fallbackName ? fallbackName.toLowerCase().replace(/\s+/g, '') : 'user');
    bioBlock.style.display = 'none';
    phoneBlock.style.display = 'none';
    birthdayBlock.style.display = 'none';
    regDateEl.textContent = '18 июля 2026';

    const currentAuthUser = auth.currentUser;
    const isMe = currentAuthUser && currentAuthUser.uid === userId;

    if (isMe) {
      editBtnProfile.style.display = 'flex';
      friendBtn.style.display = 'none';
      blockBtn.style.display = 'none';
      renderProfileProviders(currentUserProfile || {}, true);
    } else {
      editBtnProfile.style.display = 'none';
      friendBtn.style.display = 'flex';
      blockBtn.style.display = 'flex';
      renderProfileProviders({}, false);
      const mySubs = currentUserProfile && currentUserProfile.subscriptions ? currentUserProfile.subscriptions : [];
      if (mySubs.includes(userId)) {
        friendBtn.textContent = 'Отписаться';
        friendBtn.classList.add('subscribed');
      } else {
        friendBtn.textContent = 'Подписаться';
        friendBtn.classList.remove('subscribed');
      }
    }

    if (isBlockedName(fallbackName)) {
      blockBtn.innerHTML = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> Разблокировать`;
    } else {
      blockBtn.innerHTML = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg> Блокировать`;
    }

    if (fallbackAvatar) {
      avatarBox.innerHTML = `<img src="${escapeHtml(fallbackAvatar)}" alt="Avatar" onerror="avatarImgFallback(this)">`;
    } else {
      avatarBox.innerHTML = (fallbackName || 'U')[0].toUpperCase();
    }
    msgsContainer.innerHTML = '<div style="color: var(--muted); font-size: 13px; text-align: center; padding: 10px;">Загрузка...</div>';

    const sectionTitleEl = document.getElementById('npProfileSectionTitle');
    if (sectionTitleEl) sectionTitleEl.textContent = isMe ? 'Ваши публикации' : 'Публикации пользователя';

    hideAllContentPages();
    userProfileModal.style.display = 'block';
    window.scrollTo(0, 0);

    // Бейдж подписки (PRO/Lite + корона) рядом с именем и рамка аватара для Premium
    applyProfilePremiumBadge(userId);

    const statsVisibleEl = document.getElementById('npProfileStatsVisible');
    const statsHiddenEl = document.getElementById('npProfileStatsHidden');
    // Владелец профиля всегда видит свою статистику полностью
    if (isMe && statsVisibleEl && statsHiddenEl) {
      statsVisibleEl.style.display = 'flex';
      statsHiddenEl.style.display = 'none';
    }

    const friendsCountEl = document.getElementById('modalUserSubsCount');
    const followersCountEl = document.getElementById('modalUserFollowersCount');

    if (userId && !userId.startsWith('guest_')) {
      db.collection('users').doc(userId).get().then(doc => {
        if (doc.exists) {
          const data = doc.data();
          const nxStyle = data.profileStyle || {};
          const nxCard = document.getElementById('nxProfileCard');
          const nxCoverEl = document.getElementById('nxProfileCover');
          if (nxCard) nxCard.dataset.nxTheme = ['default','violet','ocean','ember'].includes(nxStyle.theme) ? nxStyle.theme : 'default';
          if (typeof nxApplyEquippedCosmetics === 'function') nxApplyEquippedCosmetics(data);
          if (nxCoverEl) {
            const cover = typeof nxStyle.coverUrl === 'string' && /^https:\/\/[a-z0-9.-]+(?::\d+)?(?:\/[^\s\"'()<>]*)?$/i.test(nxStyle.coverUrl) ? nxStyle.coverUrl : '';
            nxCoverEl.style.display = cover ? 'block' : 'none';
            nxCoverEl.style.backgroundImage = cover ? `linear-gradient(90deg,rgba(8,8,14,.25),rgba(8,8,14,.05)),url("${cover.replace(/["\\]/g, '')}")` : 'none';
          }
          if (data.username) {
            nameEl.textContent = data.username;
            handleEl.textContent = '@' + data.username.toLowerCase().replace(/\s+/g, '');
            const activeTier = getNexoraSubscriptionTier(data);
            const effect = activeTier === 'premium' && data.profileStyle ? data.profileStyle.nickEffect : 'none';
            nameEl.classList.remove('nx-nick-neon','nx-nick-glow','nx-nick-shimmer','nx-nick-gradient');
            const effectClass = ({neon:'nx-nick-neon',glow:'nx-nick-glow',shimmer:'nx-nick-shimmer',gradient:'nx-nick-gradient'})[effect];
            if (effectClass) nameEl.classList.add(effectClass);
            if (data.nickColor && nxIsSafeNickColor(data.nickColor, activeTier === 'premium')) { if (/^linear-gradient/i.test(data.nickColor) && activeTier === 'premium') { nameEl.style.background = data.nickColor; nameEl.style.webkitBackgroundClip = 'text'; nameEl.style.backgroundClip = 'text'; nameEl.style.color = 'transparent'; } else { nameEl.style.background = ''; nameEl.style.color = data.nickColor; } }
          }
          if (data.bio) {
            bioEl.textContent = data.bio;
            bioBlock.style.display = 'flex';
          }
        if ((isMe || isAdmin()) && !data.phone && !data.birthday) {
          db.collection('users').doc(userId).collection('private').doc('data').get().then(snap => {
            if (activeViewingUserId !== userId || !snap.exists) return;
            const own = snap.data();
            if (own.phone) { phoneEl.textContent = own.phone; phoneBlock.style.display = 'flex'; }
            if (own.birthday) { birthdayEl.textContent = own.birthday; birthdayBlock.style.display = 'flex'; }
          }).catch(() => {});
        }
          if (data.phone) {
            phoneEl.textContent = data.phone;
            phoneBlock.style.display = 'flex';
          }
          if (data.birthday) {
            birthdayEl.textContent = data.birthday;
            birthdayBlock.style.display = 'flex';
          }
          if (data.createdAt) {
            const d = data.createdAt.toDate ? data.createdAt.toDate() : new Date(data.createdAt);
            const monthNames = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
            regDateEl.textContent = `${d.getDate()} ${monthNames[d.getMonth()]} ${d.getFullYear()}`;
          }
          renderProfileProviders(data, isMe);
          if (data.avatarUrl) {
            avatarBox.innerHTML = `<img src="${escapeHtml(data.avatarUrl)}" alt="Avatar" onerror="avatarImgFallback(this)">`;
          } else {
            avatarBox.innerHTML = (data.username || fallbackName || 'U')[0].toUpperCase();
          }

          // Приватность: показывать подписки/подписчиков другим пользователям, только если владелец это разрешил
          const statsAllowed = isMe || data.showFollowStats !== false;
          if (!isMe && statsVisibleEl && statsHiddenEl) {
            statsVisibleEl.style.display = statsAllowed ? 'flex' : 'none';
            statsHiddenEl.style.display = statsAllowed ? 'none' : 'flex';
          }
          if (statsAllowed) {
            friendsCountEl.textContent = data.subscriptions ? data.subscriptions.length : 0;
            db.collection('users').where('subscriptions', 'array-contains', userId).get().then(snap => {
              followersCountEl.textContent = snap.size;
            }).catch(() => { followersCountEl.textContent = 0; });
          }
        }
      }).catch(e => console.error(e));
    } else if (statsVisibleEl && statsHiddenEl) {
      statsVisibleEl.style.display = 'flex';
      statsHiddenEl.style.display = 'none';
      friendsCountEl.textContent = 0;
      followersCountEl.textContent = 0;
    }

    if (isMe) {
      friendsCountEl.textContent = (currentUserProfile && currentUserProfile.subscriptions) ? currentUserProfile.subscriptions.length : 0;
      db.collection('users').where('subscriptions', 'array-contains', userId).get().then(snap => {
        followersCountEl.textContent = snap.size;
      }).catch(() => { followersCountEl.textContent = 0; });
    }

    const userMsgs = currentMessagesList.filter(m => (m.userId === userId || m.author === fallbackName) && (m.accessMode !== 'link' || isMe));
    currentProfileUserMsgs = userMsgs;
    document.getElementById('modalUserPostsCount').textContent = userMsgs.length;
    const postsCountHiddenEl = document.getElementById('modalUserPostsCountHidden');
    if (postsCountHiddenEl) postsCountHiddenEl.textContent = userMsgs.length;

    // Сброс на вкладку "Посты" при каждом открытии профиля
    currentProfileTab = 'posts';
    currentProfileIsMe = isMe;
    nxProfileInventoryType='all';nxProfileInventoryRarity='all';nxProfileInventorySort='rarity';
    ['npTabPosts', 'npTabHidden', 'npTabSaved', 'npTabRatings', 'npTabComments', 'npTabInventory'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('active', id === 'npTabPosts');
    });
    // Скрытые/Сохранённые/Оценки/Комментарии — личные данные текущего браузера,
    // имеют смысл только на СВОЁМ профиле, у чужого их не показываем.
    ['npTabHidden', 'npTabSaved', 'npTabRatings', 'npTabComments', 'npTabInventory'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = isMe ? '' : 'none';
    });
    resetProfileFilterPanel();
    const profileFilterWrap=document.querySelector('.np-filter-wrap');if(profileFilterWrap)profileFilterWrap.style.display='';
    const profileSectionTitle=document.getElementById('npProfileSectionTitle');if(profileSectionTitle)profileSectionTitle.textContent=isMe?'Ваши публикации':'Публикации пользователя';

    renderCurrentProfilePosts();
  }

  // Состояние панели фильтрации на странице профиля
  let profileFilterState = { period: 'all_time', sort: 'newest', type: 'all', censor: 'off' };
  // true, если сейчас открыт СВОЙ профиль (а не чужой) — от этого зависит,
  // показывать ли личные вкладки (Скрытые/Сохранённые/Оценки/Комментарии)
  let currentProfileIsMe = false;

  // Открыть/закрыть панель фильтрации на странице профиля
  window.toggleProfileFilterPanel = function() {
    const panel = document.getElementById('npFilterPanel');
    const btn = document.getElementById('npFilterToggleBtn');
    if (!panel) return;
    const isOpen = panel.style.display !== 'none';
    panel.style.display = isOpen ? 'none' : 'block';
    if (btn) btn.classList.toggle('open', !isOpen);
  };

  // Сбросить панель фильтрации к значениям по умолчанию (при открытии профиля)
  function resetProfileFilterPanel() {
    profileFilterState = { period: 'all_time', sort: 'newest', type: 'all', censor: 'off' };
    const panel = document.getElementById('npFilterPanel');
    const btn = document.getElementById('npFilterToggleBtn');
    if (panel) panel.style.display = 'none';
    if (btn) btn.classList.remove('open');
    document.querySelectorAll('#npFilterPanel .np-filter-pill').forEach(pill => {
      const label = pill.textContent.trim();
      pill.classList.toggle('active', ['Всё время', 'Новые', 'Всё', 'Выключена'].includes(label));
    });
  }

  // Установить значение фильтра и перерисовать посты
  window.setProfileFilter = function(group, value, el) {
    profileFilterState[group] = value;
    const wrap = el.closest('.np-filter-pills');
    if (wrap) {
      wrap.querySelectorAll('.np-filter-pill').forEach(b => b.classList.remove('active'));
    }
    el.classList.add('active');
    renderCurrentProfilePosts();
  };
  // Переключить вкладку (Посты/Скрытые/Сохранённые/Оценки/Комментарии) на странице профиля
  window.switchProfilePostsTab = function (tab) {
    currentProfileTab = tab;
    const idByTab = { posts: 'npTabPosts', hidden: 'npTabHidden', saved: 'npTabSaved', ratings: 'npTabRatings', comments: 'npTabComments', inventory: 'npTabInventory' };
    Object.keys(idByTab).forEach(key => {
      const el = document.getElementById(idByTab[key]);
      if (el) el.classList.toggle('active', key === tab);
    });
    const filterWrap=document.querySelector('.np-filter-wrap');
    if(filterWrap)filterWrap.style.display=tab==='inventory'?'none':'';
    const sectionTitle=document.getElementById('npProfileSectionTitle');
    if(sectionTitle)sectionTitle.textContent=tab==='inventory'?'Коллекция предметов':(currentProfileIsMe?'Ваши публикации':'Публикации пользователя');
    renderCurrentProfilePosts();
  };

  // Общий рендер карточек постов (переиспользуется вкладками Посты/Сохранённые/Оценки)
  function renderProfilePostCards(list, opts) {
    opts = opts || {};
    return list.map(m => {
      const timeInfo = formatMessageTime(m.createdAt, m.localTime);
      const linkBadge = m.accessMode === 'link' ? '<span class="np-link-badge">только по ссылке</span>' : '';
      const copyBtn = m.image ? `<button type="button" class="np-copy-link-btn" onclick="copyPostLink('${m.id}')">Скопировать ссылку</button>` : '';
      const extraBadge = opts.badgeFor ? (opts.badgeFor(m) || '') : '';
      return `
        <div class="np-profile-post-card">
          <div class="np-profile-post-time">${timeInfo.display} ${linkBadge} ${extraBadge}</div>
          <div>${richText(m.text || '')}</div>
          ${copyBtn}
        </div>
      `;
    }).join('');
  }

  // Отрисовать публикации текущего просматриваемого профиля с учётом вкладки и сортировки
  window.renderCurrentProfilePosts = function () {
    const msgsContainer = document.getElementById('modalUserMessages');
    if (!msgsContainer) return;

    if (currentProfileTab === 'inventory') { nxRenderProfileInventory(msgsContainer); return; }

    // ---------- Скрытые: список скрытых автором авторов (личное, только на своём профиле) ----------
    if (currentProfileTab === 'hidden') {
      const all = pruneHiddenAuthors();
      const keys = Object.keys(all);
      if (keys.length === 0) {
        msgsContainer.innerHTML = '<div class="np-profile-empty">Вы никого не скрывали. Нажмите «⋮» → «Не интересно» на посте в ленте.</div>';
        return;
      }
      msgsContainer.innerHTML = `<div class="st-list">${keys.map(k => {
        const e = all[k];
        const nm = e.name || 'автор';
        return `<div class="st-row">
          <div class="st-avatar">${escapeHtml((nm[0] || '?')).toUpperCase()}</div>
          <div class="st-row-info"><div class="st-row-name">@${escapeHtml(nm)}</div><div class="st-row-sub">${escapeHtml(hiddenUntilLabel(e))}</div></div>
          <button type="button" class="st-unhide" data-key="${escapeHtml(k)}">Вернуть</button>
        </div>`;
      }).join('')}</div>`;
      msgsContainer.querySelectorAll('.st-unhide').forEach(btn => {
        btn.onclick = () => {
          const store = loadHiddenAuthors();
          delete store[btn.getAttribute('data-key')];
          saveHiddenAuthors(store);
          renderCurrentProfilePosts();
          renderPhotosGrid();
          showToast('Автор снова в ленте');
        };
      });
      return;
    }

    // ---------- Сохранённые: посты, добавленные через «⋮» → «Сохранить» ----------
    if (currentProfileTab === 'saved') {
      const savedIds = loadSavedPosts();
      const list = currentMessagesList.filter(m => savedIds.includes(m.id))
        .sort((a, b) => {
          const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (a.localTime || 0);
          const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (b.localTime || 0);
          return tB - tA;
        });
      msgsContainer.innerHTML = list.length === 0
        ? '<div class="np-profile-empty">Сохранённых публикаций нет. Нажмите «⋮» → «Сохранить» на посте в ленте.</div>'
        : renderProfilePostCards(list);
      return;
    }

    // ---------- Оценки: посты, за которые голосовали ⬆/⬇ или ставили эмодзи-реакцию ----------
    if (currentProfileTab === 'ratings') {
      const ratedIds = getRatedPostIds();
      const list = currentMessagesList.filter(m => ratedIds.has(m.id))
        .sort((a, b) => {
          const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (a.localTime || 0);
          const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (b.localTime || 0);
          return tB - tA;
        });
      msgsContainer.innerHTML = list.length === 0
        ? '<div class="np-profile-empty">Вы пока не оценивали посты.</div>'
        : renderProfilePostCards(list, {
            badgeFor: m => {
              const vote = localStorage.getItem(`postvote_${m.id}`);
              if (vote === 'up') return '<span class="np-link-badge">ваш голос: ⬆</span>';
              if (vote === 'down') return '<span class="np-link-badge">ваш голос: ⬇</span>';
              return '<span class="np-link-badge">ваша реакция</span>';
            }
          });
      return;
    }

    // ---------- Комментарии: локальная история собственных комментариев ----------
    if (currentProfileTab === 'comments') {
      const mine = loadMyComments().slice().reverse(); // новые сверху
      if (mine.length === 0) {
        msgsContainer.innerHTML = '<div class="np-profile-empty">Вы пока не оставляли комментариев.</div>';
        return;
      }
      msgsContainer.innerHTML = mine.map(c => {
        const post = currentMessagesList.find(m => m.id === c.msgId);
        const timeInfo = formatMessageTime(null, c.ts);
        const postPreview = post ? escapeHtml((post.text || '').slice(0, 60)) : 'пост недоступен';
        return `
          <div class="np-profile-post-card">
            <div class="np-profile-post-time">${timeInfo.display}</div>
            <div style="color: var(--muted); font-size: 12px; margin-bottom: 4px;">Комментарий к посту: «${postPreview}${post && (post.text || '').length > 60 ? '…' : ''}»</div>
            <div>${richText(c.text)}</div>
          </div>
        `;
      }).join('');
      return;
    }

    // ---------- Посты (по умолчанию) ----------
    if (currentProfileUserMsgs.length === 0) {
      msgsContainer.innerHTML = '<div class="np-profile-empty">Здесь пока нет публикаций.</div>';
      return;
    }

    const sortMode = profileFilterState.sort === 'oldest' ? 'oldest' : 'newest';
    const now = Date.now();
    const periodCutoffs = {
      today: now - 24 * 60 * 60 * 1000,
      week: now - 7 * 24 * 60 * 60 * 1000,
      month: now - 30 * 24 * 60 * 60 * 1000,
      year: now - 365 * 24 * 60 * 60 * 1000,
      all_time: 0
    };
    const cutoff = periodCutoffs[profileFilterState.period] ?? 0;

    let filtered = currentProfileUserMsgs.filter(m => {
      const t = m.createdAt?.toMillis ? m.createdAt.toMillis() : (m.localTime || 0);
      if (t < cutoff) return false;
      if (profileFilterState.type !== 'all' && m.type && m.type !== profileFilterState.type) return false;
      return true;
    });

    if (filtered.length === 0) {
      msgsContainer.innerHTML = '<div class="np-profile-empty">Ничего не найдено по выбранным фильтрам.</div>';
      return;
    }

    const sorted = filtered.sort((a, b) => {
      const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (a.localTime || 0);
      const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (b.localTime || 0);
      return sortMode === 'oldest' ? timeA - timeB : timeB - timeA;
    });

    msgsContainer.innerHTML = renderProfilePostCards(sorted);
  };

  // Единая функция подписки/отписки от автора (используется и в профиле, и в просмотре поста)
  window.toggleSubscription = function(targetId, targetName, opts) {
    opts = opts || {};
    const user = auth.currentUser;
    if (!user) {
      showToast('Войдите в аккаунт, чтобы подписываться на авторов', 'error');
      return;
    }
    if (user.uid === targetId) {
      showToast('Нельзя подписаться на самого себя', 'error');
      return;
    }
    if (!currentUserProfile.subscriptions) currentUserProfile.subscriptions = [];
    const idx = currentUserProfile.subscriptions.indexOf(targetId);
    let nowSubscribed;
    if (idx > -1) {
      currentUserProfile.subscriptions.splice(idx, 1);
      nowSubscribed = false;
      showToast(`Вы отписались от @${targetName}`);
    } else {
      currentUserProfile.subscriptions.push(targetId);
      nowSubscribed = true;
      showToast(`Вы подписались на @${targetName}`);
      sendPersonalNotification(targetId, 'subscribe', 'Новый подписчик', `${currentUserProfile.username || 'Пользователь'} подписался(-ась) на вас`);
    }
    db.collection('users').doc(user.uid).update({
      subscriptions: currentUserProfile.subscriptions
    }).catch(err => console.error(err));

    if (opts.badgeEl) {
      opts.badgeEl.classList.toggle('subscribed', nowSubscribed);
      opts.badgeEl.title = nowSubscribed ? 'Отписаться' : 'Подписаться';
      opts.badgeEl.innerHTML = nowSubscribed
        ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`
        : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`;
    }
    return nowSubscribed;
  };

  // Подписка/отписка от автора поста (кнопка "+" на аватаре в просмотре поста)
  window.toggleAuthorSubscription = function(targetId, authorName, msgId) {
    const badge = document.getElementById(`subBadge_${msgId}`);
    const nowSubscribed = window.toggleSubscription(targetId, authorName, { badgeEl: badge });
    const followBtn = document.getElementById(`reelFollow_${msgId}`);
    if (followBtn && nowSubscribed !== undefined) {
      followBtn.textContent = nowSubscribed ? 'Вы подписаны' : 'Подписаться';
      followBtn.classList.toggle('subscribed', !!nowSubscribed);
    }
    return nowSubscribed;
  };

  window.toggleSubscriptionFromModal = function() {
    if (!activeViewingUserId) return;
    const nowSubscribed = window.toggleSubscription(activeViewingUserId, activeViewingUserName || '');
    const btn = document.getElementById('modalFriendActionBtn');
    if (btn && nowSubscribed !== undefined) {
      btn.textContent = nowSubscribed ? 'Отписаться' : 'Подписаться';
      btn.classList.toggle('subscribed', nowSubscribed);
      const followersCountEl = document.getElementById('modalUserFollowersCount');
      if (followersCountEl) {
        const cur = parseInt(followersCountEl.textContent, 10) || 0;
        followersCountEl.textContent = nowSubscribed ? cur + 1 : Math.max(0, cur - 1);
      }
    }
  };

  window.toggleBlockCurrentUser = function() {
    if (!activeViewingUserName) return;
    const currentAuthUser = auth.currentUser;
    if (currentAuthUser && activeViewingUserId && currentAuthUser.uid === activeViewingUserId) {
      showToast('Нельзя заблокировать самого себя', 'error');
      return;
    }
    const index = blockedUsers.findIndex(b => b.name === activeViewingUserName);
    if (index > -1) {
      blockedUsers.splice(index, 1);
      showToast(`Пользователь ${activeViewingUserName} разблокирован`);
    } else {
      const avatarBoxEl = document.getElementById('modalUserAvatar');
      const avatarImg = avatarBoxEl ? avatarBoxEl.querySelector('img') : null;
      blockedUsers.push({
        id: activeViewingUserId || '',
        name: activeViewingUserName,
        avatarUrl: avatarImg ? avatarImg.getAttribute('src') : ''
      });
      showToast(`Пользователь ${activeViewingUserName} добавлен в чёрный список`);
    }
    saveBlockedUsers();
    renderBlacklist();
    closeUserProfileModal();
    sortAndRender();
  };

  // Разблокировать пользователя прямо из списка чёрного списка (настройки аккаунта)
  window.unblockUserFromBlacklist = function(name) {
    const index = blockedUsers.findIndex(b => b.name === name);
    if (index === -1) return;
    blockedUsers.splice(index, 1);
    saveBlockedUsers();
    renderBlacklist();
    sortAndRender();
    showToast(`Пользователь ${name} разблокирован`);
  };

  // Отрисовать список заблокированных пользователей во вкладке "Чёрный список"
  function renderBlacklist() {
    const container = document.getElementById('blacklistContainer');
    if (!container) return;
    if (blockedUsers.length === 0) {
      container.innerHTML = '<div style="color: var(--muted); text-align: center; padding: 20px;">Список пуст</div>';
      return;
    }
    container.innerHTML = blockedUsers.map(b => {
      const safeName = escapeHtml(b.name);
      const avatarHtml = b.avatarUrl
        ? `<img src="${escapeHtml(b.avatarUrl)}" onerror="avatarImgFallback(this)">`
        : safeName.charAt(0).toUpperCase();
      return `
        <div class="blacklist-item">
          <div class="blacklist-item-avatar">${avatarHtml}</div>
          <div class="blacklist-item-name">${safeName}</div>
          <button type="button" class="blacklist-unblock-btn" onclick="unblockUserFromBlacklist('${safeName.replace(/'/g, "\\'")}')">Разблокировать</button>
        </div>
      `;
    }).join('');
  }

  /* ===== МОДАЛКА "ПОДПИСКИ / ПОДПИСЧИКИ" ===== */
  let followModalTab = 'following';
  let followModalUserId = null;
  let followModalUserName = null;
  let followModalFollowingCache = null;
  let followModalFollowersCache = null;

  // Открыть модалку со списком подписок/подписчиков просматриваемого профиля
  function openFollowModal(tab) {
    if (!activeViewingUserId && !activeViewingUserName) return;
    followModalUserId = activeViewingUserId;
    followModalUserName = activeViewingUserName || 'Пользователь';
    followModalFollowingCache = null;
    followModalFollowersCache = null;

    const usernameEl = document.getElementById('followModalUsername');
    if (usernameEl) usernameEl.textContent = '@' + followModalUserName;

    const followingCountEl = document.getElementById('modalUserSubsCount');
    const followersCountEl = document.getElementById('modalUserFollowersCount');
    const followTabFollowingCount = document.getElementById('followTabFollowingCount');
    const followTabFollowersCount = document.getElementById('followTabFollowersCount');
    if (followTabFollowingCount) followTabFollowingCount.textContent = followingCountEl ? followingCountEl.textContent : '0';
    if (followTabFollowersCount) followTabFollowersCount.textContent = followersCountEl ? followersCountEl.textContent : '0';

    const searchInput = document.getElementById('followModalSearchInput');
    if (searchInput) searchInput.value = '';

    switchFollowModalTab(tab || 'following');
    document.getElementById('followListModal').classList.add('show');
  }

  // Закрыть модалку "Подписки / Подписчики"
  function closeFollowModal() {
    const modal = document.getElementById('followListModal');
    if (modal) modal.classList.remove('show');
  }

  // Переключить вкладку "Подписки" / "Подписчики" внутри модалки
  function switchFollowModalTab(tab) {
    followModalTab = tab;
    const tabFollowing = document.getElementById('followTabFollowing');
    const tabFollowers = document.getElementById('followTabFollowers');
    if (tabFollowing) tabFollowing.classList.toggle('active', tab === 'following');
    if (tabFollowers) tabFollowers.classList.toggle('active', tab === 'followers');
    renderFollowModalList();
  }

  // Загрузить (с кэшированием) и отрисовать список пользователей в модалке, с учётом поиска
  function renderFollowModalList() {
    const container = document.getElementById('followModalListContainer');
    if (!container) return;

    const paint = (list) => {
      const query = (document.getElementById('followModalSearchInput').value || '').trim().toLowerCase().replace(/^@/, '');
      const filtered = query
        ? list.filter(u => (u.username || '').toLowerCase().includes(query))
        : list;
      if (filtered.length === 0) {
        container.innerHTML = `<div style="color: var(--muted); text-align: center; padding: 24px;">${query ? 'Никого не найдено' : (followModalTab === 'following' ? 'Подписок пока нет' : 'Подписчиков пока нет')}</div>`;
        return;
      }
      container.innerHTML = filtered.map(u => {
        const safeName = escapeHtml(u.username || 'Пользователь');
        const avatarHtml = u.avatarUrl
          ? `<img src="${escapeHtml(u.avatarUrl)}" onerror="avatarImgFallback(this)">`
          : safeName.charAt(0).toUpperCase();
        return `
          <div class="blacklist-item follow-modal-item" onclick="closeFollowModal(); openUserProfile('${escapeHtml(u.id)}', '${safeName.replace(/'/g, "\\'")}', '${escapeHtml(u.avatarUrl || '')}')">
            <div class="blacklist-item-avatar">${avatarHtml}</div>
            <div class="blacklist-item-name">@${safeName}</div>
          </div>
        `;
      }).join('');
    };

    if (followModalTab === 'following') {
      if (followModalFollowingCache) { paint(followModalFollowingCache); return; }
      container.innerHTML = '<div style="color: var(--muted); text-align: center; padding: 24px;">Загрузка...</div>';
      const currentAuthUser = auth.currentUser;
      const isMe = !!(currentAuthUser && followModalUserId && currentAuthUser.uid === followModalUserId);
      const idsPromise = isMe
        ? Promise.resolve((currentUserProfile && currentUserProfile.subscriptions) || [])
        : (followModalUserId && !followModalUserId.startsWith('guest_')
          ? db.collection('users').doc(followModalUserId).get().then(doc => (doc.exists && doc.data().subscriptions) || [])
          : Promise.resolve([]));
      idsPromise.then(ids => {
        if (!ids.length) { followModalFollowingCache = []; paint([]); return; }
        return Promise.all(ids.map(id => db.collection('users').doc(id).get()
          .then(d => d.exists ? { id, username: d.data().username, avatarUrl: d.data().avatarUrl } : null)
          .catch(() => null)))
          .then(list => {
            followModalFollowingCache = list.filter(Boolean);
            paint(followModalFollowingCache);
          });
      }).catch(() => { followModalFollowingCache = []; paint([]); });
    } else {
      if (followModalFollowersCache) { paint(followModalFollowersCache); return; }
      container.innerHTML = '<div style="color: var(--muted); text-align: center; padding: 24px;">Загрузка...</div>';
      if (!followModalUserId || followModalUserId.startsWith('guest_')) { followModalFollowersCache = []; paint([]); return; }
      db.collection('users').where('subscriptions', 'array-contains', followModalUserId).get().then(snap => {
        followModalFollowersCache = snap.docs.map(d => ({ id: d.id, username: d.data().username, avatarUrl: d.data().avatarUrl }));
        paint(followModalFollowersCache);
      }).catch(() => { followModalFollowersCache = []; paint([]); });
    }
  }

  window.openFollowModal = openFollowModal;
  window.closeFollowModal = closeFollowModal;
  window.switchFollowModalTab = switchFollowModalTab;
  window.renderFollowModalList = renderFollowModalList;

  const followListModalEl = document.getElementById('followListModal');
  if (followListModalEl) {
    followListModalEl.addEventListener('click', (e) => { if (e.target === followListModalEl) closeFollowModal(); });
  }

  // Закрыть страницу профиля пользователя и вернуться туда, откуда пришли
  function closeUserProfileModal() {
    userProfileModal.style.display = 'none';
    switchTab(lastActiveTab || 'main');
  }

  supportModal.addEventListener('click', (e) => { if (e.target === supportModal) closeSupportModal(); });
  donateModal.addEventListener('click', (e) => { if (e.target === donateModal) closeDonateModal(); });
  document.getElementById('supportProjectModal').addEventListener('click', (e) => { if (e.target.id === 'supportProjectModal') closeSupportProjectModal(); });
  rulesModal.addEventListener('click', (e) => { if (e.target === rulesModal) closeRulesModal(); });
  suggestVideoModal.addEventListener('click', (e) => { if (e.target === suggestVideoModal) closeSuggestVideoModal(); });
  loginModal.addEventListener('click', (e) => { if (e.target === loginModal) closeLoginModal(); });
  registerModal.addEventListener('click', (e) => { if (e.target === registerModal) closeRegisterModal(); });
  editProfileModal.addEventListener('click', (e) => { if (e.target === editProfileModal) closeEditProfileModal(); });
  reportsModal.addEventListener('click', (e) => { if (e.target === reportsModal) closeReportsModal(); });
  adminPanelModal.addEventListener('click', (e) => { if (e.target === adminPanelModal) closeAdminPanelModal(); });
  subsAdminModal.addEventListener('click', (e) => { if (e.target === subsAdminModal) closeSubsAdminModal(); });
  banAdminModal.addEventListener('click', (e) => { if (e.target === banAdminModal) closeBanAdminModal(); });
  topDonatorsModal.addEventListener('click', (e) => { if (e.target === topDonatorsModal) closeTopDonatorsModal(); });
  settingsModal.addEventListener('click', (e) => { if (e.target === settingsModal) closeSettingsModal(); });

  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const sunIcon = document.getElementById('sunIcon');
  const moonIcon = document.getElementById('moonIcon');
  // Дублирующие иконки темы внутри нижнего мобильного меню (кнопка "Тема"
  // на мобильных просто кликает themeToggleBtn, см. ниже)
  const mobSunIcon = document.getElementById('settingsThemeSunIcon');
  const mobMoonIcon = document.getElementById('settingsThemeMoonIcon');

  // Переключить тему оформления (светлая/тёмная)
  function setTheme(isLight) {
    const theme = isLight ? 'light' : 'dark';
    document.body.classList.toggle('light-theme', isLight);
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;

    if (sunIcon) sunIcon.style.display = isLight ? 'block' : 'none';
    if (moonIcon) moonIcon.style.display = isLight ? 'none' : 'block';
    if (mobSunIcon) mobSunIcon.style.display = isLight ? 'block' : 'none';
    if (mobMoonIcon) mobMoonIcon.style.display = isLight ? 'none' : 'block';

    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute('content', isLight ? '#f0f2f5' : '#18191c');
    try { localStorage.setItem('discoragen_theme', theme); } catch (error) {
      console.warn('Не удалось сохранить тему оформления:', error);
    }
  }

  let savedTheme = 'dark';
  try { savedTheme = localStorage.getItem('discoragen_theme') || 'dark'; } catch (error) {}
  setTheme(savedTheme === 'light');

  themeToggleBtn.addEventListener('click', () => {
    setTheme(!document.body.classList.contains('light-theme'));
  });

  const firebaseConfig = {
    apiKey: "AIzaSyDcgAxaEm0rKEbfL597920nX4fqgyD3BdE",
    authDomain: "guestbook-site-5b1ab.firebaseapp.com",
    projectId: "guestbook-site-5b1ab",
    storageBucket: "guestbook-site-5b1ab.firebasestorage.app",
    messagingSenderId: "593355741478",
    appId: "1:593355741478:web:472142384f1347cbabc9e7"
  };
  firebase.initializeApp(firebaseConfig);
  let db = firebase.firestore();
  const primaryDb = db;

  // Включаем офлайн-кэш Firestore — уже загруженные ранее сообщения/видео
  // будут показываться мгновенно из локального кэша, даже при плохом/нестабильном
  // соединении (например, при включенном VPN), а актуализация произойдет,
  // когда соединение восстановится.
  db.enablePersistence({ synchronizeTabs: true }).catch((err) => {
    if (err.code === 'failed-precondition') {
      // Сайт открыт в нескольких вкладках одновременно — кэш можно включить только в одной
      console.warn('Firestore persistence: открыто несколько вкладок, офлайн-кэш отключен');
    } else if (err.code === 'unimplemented') {
      // Браузер не поддерживает нужные технологии (редкие/старые браузеры)
      console.warn('Firestore persistence: браузер не поддерживает офлайн-кэш');
    }
  });
  let auth = firebase.auth();
  const primaryAuth = auth;

  // ===================== ВХОД / РЕГИСТРАЦИЯ ЧЕРЕЗ TELEGRAM + МУЛЬТИАККАУНТЫ =====================
  // Работает в ОБЫЧНОМ браузере (не путать с Mini App выше). Позволяет войти/зарегистрироваться
  // одним кликом через Telegram вместо email+пароля, и хранить несколько Telegram-аккаунтов
  // на одном устройстве с переключением между ними без потери данных.
  //
  // Как это устроено технически: у сайта нет своего сервера для проверки подписи Telegram,
  // поэтому у КАЖДОГО Telegram-аккаунта — свой отдельный экземпляр Firebase-приложения
  // (firebase.initializeApp с уникальным именем "tg_<telegramId>") со своей анонимной
  // Firebase-сессией. Это позволяет:
  //   1) при повторном входе тем же Telegram-аккаунтом — переиспользовать ТУ ЖЕ сессию
  //      (а не плодить новые анонимные аккаунты при каждом перезаходе — именно из-за этого
  //      раньше рос счётчик "всего пользователей");
  //   2) хранить несколько разных Telegram-аккаунтов одновременно и мгновенно переключаться
  //      между ними без повторного входа через Telegram;
  //   3) удалять аккаунт целиком по кнопке (Firestore-профиль + сама Firebase-сессия).
  // Ограничение: аккаунты привязаны к ЭТОМУ браузеру/устройству — на другом устройстве это
  // будет уже другой набор аккаунтов. Полная синхронизация между устройствами потребовала бы
  // сервера, проверяющего подпись Telegram (Cloud Function + Admin SDK).
  const TELEGRAM_AUTH_BOT_USERNAME = 'ObshazhnyaApp_Bot';
  const TG_ACCOUNTS_KEY = 'tgAccountsList';
  const TG_ACTIVE_KEY = 'tgActiveTelegramId';

  // Загрузить список сохранённых Telegram-аккаунтов из localStorage
  function loadTgAccounts() {
    try { return JSON.parse(localStorage.getItem(TG_ACCOUNTS_KEY) || '[]'); } catch (e) { return []; }
  }
  // Сохранить список Telegram-аккаунтов в localStorage
  function saveTgAccounts(list) { localStorage.setItem(TG_ACCOUNTS_KEY, JSON.stringify(list)); }
  // Добавить или обновить метаданные Telegram-аккаунта в сохранённом списке
  function upsertTgAccountMeta(meta) {
    const list = loadTgAccounts();
    const idx = list.findIndex(a => String(a.telegramId) === String(meta.telegramId));
    if (idx >= 0) list[idx] = Object.assign({}, list[idx], meta); else list.push(meta);
    saveTgAccounts(list);
  }
  // Удалить Telegram-аккаунт из сохранённого списка
  function removeTgAccountMeta(telegramId) {
    saveTgAccounts(loadTgAccounts().filter(a => String(a.telegramId) !== String(telegramId)));
  }

  // Получить (или создать) отдельный экземпляр Firebase-приложения для Telegram-аккаунта
  function getTgApp(telegramId) {
    const appName = 'tg_' + telegramId;
    const existing = firebase.apps.find(a => a.name === appName);
    return existing || firebase.initializeApp(firebaseConfig, appName);
  }

  // Подключить виджет входа через Telegram в указанный контейнер
  function mountTelegramAuthWidget(containerId) {
    const wrap = document.getElementById(containerId);
    if (!wrap || wrap.dataset.mounted) return;
    wrap.dataset.mounted = '1';
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://telegram.org/js/telegram-widget.js?22';
    script.setAttribute('data-telegram-login', TELEGRAM_AUTH_BOT_USERNAME);
    script.setAttribute('data-size', 'large');
    script.setAttribute('data-radius', '10');
    script.setAttribute('data-onauth', 'onTelegramAuth(user)');
    script.setAttribute('data-request-access', 'write');
    wrap.appendChild(script);
  }

  // authEpoch защищает от гонки: если пока грузился профиль пользователь успел
  // переключиться на другой аккаунт, устаревший колбэк просто ничего не сделает.
  let authEpoch = 0;

  // Проверить, не забанен ли этот же Telegram-аккаунт на КАКОМ-ЛИБО другом устройстве
  // (см. propagateTelegramBan выше — обычно бан уже применится и туда автоматически,
  // это подстраховка на случай входа с устройства, которого ещё не существовало
  // на момент бана). Если находит активный бан у "родственного" документа — сразу
  // синхронизирует его и на текущий документ и показывает блокирующий оверлей.
  function checkTelegramCrossDeviceBan(telegramId, user) {
    const tgIdNum = Number(telegramId);
    if (!telegramId || isNaN(tgIdNum) || !user) return;
    const checkEpoch = authEpoch;
    primaryDb.collection('users').where('telegramId', '==', tgIdNum).get().then(snapshot => {
      if (checkEpoch !== authEpoch) return;
      let banned = false, reason = '', bannedAt = null;
      snapshot.forEach(doc => {
        const d = doc.data();
        if (d.banned) { banned = true; reason = d.banReason || reason; bannedAt = d.bannedAt || bannedAt; }
      });
      if (!banned) return;
      const targetDb = db;
      targetDb.collection('users').doc(user.uid).set({
        banned: true,
        banReason: reason || firebase.firestore.FieldValue.delete(),
        bannedAt: bannedAt || firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).catch(err => console.error('Не удалось синхронизировать бан на это устройство:', err));
      if (currentUserProfile) { currentUserProfile.banned = true; currentUserProfile.banReason = reason; }
      showBanOverlay(reason, bannedAt);
    }).catch(err => console.error('Ошибка кросс-проверки бана Telegram-аккаунта:', err));
  }

  // Обработать успешную авторизацию пользователя (основную или через Telegram)
  function handleAuthUser(user, telegramId) {
    const myEpoch = authEpoch;
    startBanWatcher(user);
    if (typeof mergeAndRenderNotifications === 'function') mergeAndRenderNotifications();
    renderNotifications(); // пересчитать бейдж непрочитанных под текущего пользователя/гостя
    if (telegramId) checkTelegramCrossDeviceBan(telegramId, user);
    if (user) {
      db.collection('users').doc(user.uid).get().then(async doc => {
        const privateData = await nxMovePrivateData(user.uid, doc.exists ? doc.data() : null, user.email);
        if (myEpoch !== authEpoch) return;
        currentUserProfile = doc.exists ? doc.data() : { username: user.displayName || 'User', avatarUrl: '', bio: '', tags: '', phone: '', birthday: '', friends: [] };
        Object.assign(currentUserProfile, privateData);
        updateDropdownUI(user, currentUserProfile);
        sortAndRender();
        renderVideosGrid();
        renderFriendsList();
        updateGlobalStatistics();
        startPersonalNotificationsListener(user.uid);
        initialAuthResolved = true;
        tryHideInitialLoader();
      }).catch(() => {
        if (myEpoch !== authEpoch) return;
        currentUserProfile = { username: user.displayName || 'User', avatarUrl: '', bio: '', tags: '', phone: '', birthday: '', friends: [] };
        updateDropdownUI(user, currentUserProfile);
        sortAndRender();
        renderVideosGrid();
        renderFriendsList();
        startPersonalNotificationsListener(user.uid);
        initialAuthResolved = true;
        tryHideInitialLoader();
      });
    } else {
      currentUserProfile = null;
      updateDropdownUI(null, null);
      sortAndRender();
      renderVideosGrid();
      renderFriendsList();
      updateGlobalStatistics();
      stopPersonalNotificationsListener();
      initialAuthResolved = true;
      tryHideInitialLoader();
    }
  }

  // Переключение на конкретный Telegram-аккаунт (или восстановление его сессии при загрузке).
  // cb(user) вызывается один раз, когда состояние авторизации этого аккаунта известно.
  function switchToTelegramAccount(telegramId, cb) {
    authEpoch++;
    const app = getTgApp(telegramId);
    auth = app.auth();
    db = app.firestore();
    localStorage.setItem(TG_ACTIVE_KEY, String(telegramId));
    renderTgAccountSwitcher();
    if (auth.currentUser) {
      handleAuthUser(auth.currentUser, telegramId);
      if (cb) cb(auth.currentUser);
    } else {
      const authRef = auth;
      const unsub = auth.onAuthStateChanged((u) => {
        unsub();
        if (auth !== authRef) return; // уже переключились на что-то другое, пока ждали
        handleAuthUser(u, telegramId);
        if (cb) cb(u);
      });
    }
  }

  // Возврат к обычному режиму (гость или email/пароль-аккаунт основного приложения).
  // Сама Telegram-сессия НЕ уничтожается — просто перестаёт быть активной,
  // поэтому вернуться к ней потом можно без повторного входа через Telegram.
  function switchToDefaultAccount() {
    authEpoch++;
    auth = primaryAuth;
    db = primaryDb;
    localStorage.removeItem(TG_ACTIVE_KEY);
    renderTgAccountSwitcher();
    handleAuthUser(auth.currentUser);
  }

  // Вызывается автоматически виджетом Telegram после успешного входа пользователя.
  window.onTelegramAuth = function (telegramUser) {
    const displayName = telegramUser.username ? '@' + telegramUser.username : telegramUser.first_name;

    switchToTelegramAccount(telegramUser.id, (user) => {
      // Завершить создание/обновление профиля пользователя после входа через Telegram.
      // Перед этим проверяем, не забанен ли уже ЭТОТ ЖЕ Telegram-аккаунт на другом
      // устройстве (у него будет отдельный документ с тем же telegramId, но другим uid) —
      // без этой проверки забаненный пользователь мог обойти бан, просто зайдя с нового
      // браузера/устройства.
      function finalize(uid) {
        primaryDb.collection('users').where('telegramId', '==', telegramUser.id).get().then((banSnapshot) => {
          let bannedElsewhere = false, banReasonFound = '', bannedAtFound = null;
          banSnapshot.forEach(d => {
            const data = d.data();
            if (data.banned) { bannedElsewhere = true; banReasonFound = data.banReason || banReasonFound; bannedAtFound = data.bannedAt || bannedAtFound; }
          });

          db.collection('users').doc(uid).get().then((doc) => {
            const existing = doc.exists ? doc.data() : null;
            const isBanned = bannedElsewhere || (existing && existing.banned);
            const reason = banReasonFound || (existing && existing.banReason) || '';
            const bannedAt = bannedAtFound || (existing && existing.bannedAt) || null;

            const payload = {
              username: displayName,
              avatarUrl: telegramUser.photo_url || (existing && existing.avatarUrl) || '',
              telegramId: telegramUser.id,
              tgUsername: telegramUser.username || ''
            };
            if (!doc.exists) {
              Object.assign(payload, {
                bio: '', tags: '', friends: [],
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
              });
            }
            if (isBanned) {
              payload.banned = true;
              payload.banReason = reason || firebase.firestore.FieldValue.delete();
              payload.bannedAt = bannedAt || firebase.firestore.FieldValue.serverTimestamp();
            }

            const writeOp = doc.exists ? db.collection('users').doc(uid).update(payload) : db.collection('users').doc(uid).set(payload);
            writeOp.then(() => {
              upsertTgAccountMeta({ telegramId: telegramUser.id, username: displayName, avatarUrl: telegramUser.photo_url || '' });
              recordLoginLog(uid);
              closeLoginModal();
              closeRegisterModal();
              renderTgAccountSwitcher();
              if (isBanned) {
                showBanOverlay(reason, bannedAt);
                showToast('Этот Telegram-аккаунт заблокирован администратором', 'error');
              } else {
                showToast(`Вы вошли как ${displayName}`);
              }
            }).catch((err) => {
              console.error(err);
              showToast('Ошибка входа через Telegram: ' + err.message, 'error');
            });
          });
        }).catch((err) => {
          // Если сама проверка бана не удалась (например, нет сети) — не блокируем
          // вход, чтобы не сломать логин из-за временного сбоя. Просто логинимся как раньше.
          console.error('Ошибка проверки блокировки Telegram-аккаунта:', err);
          db.collection('users').doc(uid).get().then((doc) => {
            const writeOp = doc.exists
              ? db.collection('users').doc(uid).update({ username: displayName, avatarUrl: telegramUser.photo_url || doc.data().avatarUrl || '', telegramId: telegramUser.id, tgUsername: telegramUser.username || '' })
              : db.collection('users').doc(uid).set({ username: displayName, avatarUrl: telegramUser.photo_url || '', bio: '', tags: '', telegramId: telegramUser.id, tgUsername: telegramUser.username || '', friends: [], createdAt: firebase.firestore.FieldValue.serverTimestamp() });
            writeOp.then(() => {
              upsertTgAccountMeta({ telegramId: telegramUser.id, username: displayName, avatarUrl: telegramUser.photo_url || '' });
              recordLoginLog(uid);
              closeLoginModal();
              closeRegisterModal();
              renderTgAccountSwitcher();
              showToast(`Вы вошли как ${displayName}`);
            }).catch((err2) => {
              console.error(err2);
              showToast('Ошибка входа через Telegram: ' + err2.message, 'error');
            });
          });
        });
      }

      if (user) {
        finalize(user.uid);
      } else {
        auth.signInAnonymously()
          .then((cred) => finalize(cred.user.uid))
          .catch((err) => {
            console.error(err);
            showToast('Не удалось войти через Telegram. Проверь, включён ли Anonymous Auth в Firebase.', 'error');
          });
      }
    });
  };

  // Полностью удаляет Telegram-аккаунт с этого устройства: Firestore-профиль + саму сессию.
  window.deleteTgAccount = function (telegramId) {
    if (!confirm('Удалить этот Telegram-аккаунт вместе с профилем на этом устройстве? Это необратимо.')) return;
    const app = getTgApp(telegramId);
    const targetAuth = app.auth();
    const targetDb = app.firestore();

    // Выполнить удаление Telegram-аккаунта (профиль + сессия)
    function doDelete(uid) {
      targetDb.collection('users').doc(uid).delete().catch(() => {}).then(() => {
        return targetAuth.currentUser ? targetAuth.currentUser.delete() : Promise.resolve();
      }).then(() => {
        removeTgAccountMeta(telegramId);
        if (localStorage.getItem(TG_ACTIVE_KEY) === String(telegramId)) {
          switchToDefaultAccount();
        } else {
          renderTgAccountSwitcher();
        }
        showToast('Telegram-аккаунт удалён с этого устройства');
      }).catch((err) => {
        console.error(err);
        showToast('Не удалось удалить аккаунт: ' + err.message, 'error');
      });
    }

    if (targetAuth.currentUser) {
      doDelete(targetAuth.currentUser.uid);
    } else {
      const unsub = targetAuth.onAuthStateChanged((u) => {
        unsub();
        if (u) {
          doDelete(u.uid);
        } else {
          removeTgAccountMeta(telegramId);
          renderTgAccountSwitcher();
          showToast('Аккаунт удалён из списка');
        }
      });
    }
  };

  // Примечание: switchToTelegramAccount и deleteTgAccount объявлены как обычные function
  // верхнего уровня — в classic-скрипте (не module) они уже автоматически доступны глобально
  // как window.switchToTelegramAccount / window.deleteTgAccount, поэтому вызывать их из
  // onclick="..." в HTML можно напрямую, без отдельного window.-обёртки (которая раньше
  // здесь была и по ошибке вызывала бесконечную рекурсию, ломая вход).

  // Список сохранённых Telegram-аккаунтов в выпадающем меню профиля
  function renderTgAccountSwitcher() {
    const section = document.getElementById('tgAccountSwitcherSection');
    if (!section) return;
    const accounts = loadTgAccounts();
    const activeId = localStorage.getItem(TG_ACTIVE_KEY);
    const isOnTelegram = !!activeId;
    const primaryUser = primaryAuth.currentUser;

    // Показываем переключатель, если есть TG-аккаунты ИЛИ есть email-аккаунт
    if (!accounts.length && !primaryUser) {
      section.innerHTML = '';
      return;
    }

    let html = '<div class="tg-account-switch-label">Аккаунты на этом устройстве</div>';

    // Email / основной аккаунт (primary Firebase) — в общем списке, без отдельного заголовка
    if (primaryUser) {
      const emailName = primaryUser.displayName || primaryUser.email || 'Email-аккаунт';
      const isEmailActive = !isOnTelegram;
      const emailInitial = (emailName || 'E').charAt(0).toUpperCase();
      html += `
        <div class="tg-account-item ${isEmailActive ? 'active' : ''}" onclick="${isEmailActive ? '' : 'switchToDefaultAccount()'}">
          <div class="tg-account-fallback" style="background: #16a34a;">${escapeHtml(emailInitial)}</div>
          <span class="tg-account-item-name">${escapeHtml(emailName)}${isEmailActive ? ' (активен)' : ''} · email</span>
        </div>`;
    } else if (accounts.length) {
      // Нет email-сессии, но есть TG — предлагаем войти в email
      html += `
        <div class="tg-account-add-item" onclick="profileDropdown.classList.remove('show'); switchToDefaultAccount(); openLoginModal();">
          + Войти в email-аккаунт
        </div>`;
    }

    // Telegram-аккаунты — в том же общем списке
    if (accounts.length) {
      accounts.forEach((acc) => {
        const isActive = String(acc.telegramId) === String(activeId);
        const safeName = escapeHtml(acc.username || 'Telegram');
        const avatarHtml = acc.avatarUrl
          ? `<img src="${escapeHtml(acc.avatarUrl)}" alt="">`
          : `<div class="tg-account-fallback">${escapeHtml((acc.username || '?').replace('@', '').charAt(0).toUpperCase())}</div>`;
        html += `
          <div class="tg-account-item ${isActive ? 'active' : ''}" onclick="${isActive ? '' : `switchToTelegramAccount('${acc.telegramId}')`}">
            ${avatarHtml}
            <span class="tg-account-item-name">${safeName}${isActive ? ' (активен)' : ''} · Telegram</span>
            <button type="button" class="tg-account-item-remove" onclick="event.stopPropagation(); deleteTgAccount('${acc.telegramId}')" title="Удалить аккаунт">✕</button>
          </div>`;
      });
    }

    html += `<div class="tg-account-add-item" onclick="profileDropdown.classList.remove('show'); openLoginModal();">+ Добавить аккаунт</div>`;

    section.innerHTML = html;
  }

  // Восстанавливаем активный Telegram-аккаунт при загрузке страницы, если он был выбран ранее
  const savedActiveTelegramId = localStorage.getItem(TG_ACTIVE_KEY);
  if (savedActiveTelegramId) {
    switchToTelegramAccount(savedActiveTelegramId);
  }

  // Основная (email/пароль) сессия — обрабатываем её изменения, но только пока
  // активен именно основной аккаунт (не Telegram-аккаунт).
  primaryAuth.onAuthStateChanged((user) => {
    // Всегда обновляем список аккаунтов (чтобы email-аккаунт появился в переключателе)
    renderTgAccountSwitcher();
    if (auth !== primaryAuth) return;
    handleAuthUser(user);
  });
  // ===================== /ВХОД ЧЕРЕЗ TELEGRAM =====================


  // ===================== TELEGRAM MINI APP =====================
  // Работает только когда сайт открыт внутри Telegram (кнопка меню/Web App у бота).
  // При обычном открытии в браузере window.Telegram будет отсутствовать —
  // весь блок ниже просто ничего не сделает и сайт будет работать как обычный сайт.
  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  let tgUser = null;

  if (tg) {
    tg.ready();
    tg.expand(); // разворачиваем на весь экран, а не половину
    if (typeof tg.disableVerticalSwipes === 'function') {
      tg.disableVerticalSwipes(); // чтобы свайп вниз внутри страницы не закрывал приложение
    }
    if (typeof tg.setHeaderColor === 'function') {
      try { tg.setHeaderColor('#18191c'); } catch (e) {}
    }
    if (typeof tg.setBackgroundColor === 'function') {
      try { tg.setBackgroundColor('#18191c'); } catch (e) {}
    }

    // Данные пользователя Telegram (имя, ник, фото), доступные сразу без запроса.
    // ВАЖНО: это НЕ проверенные данные — их можно подделать на клиенте, поэтому
    // используем их только для удобства (автозаполнение), а не как замену входу.
    tgUser = tg.initDataUnsafe && tg.initDataUnsafe.user ? tg.initDataUnsafe.user : null;

    // Кнопка "Назад" Telegram вместо обычной кнопки закрытия модалок.
    tg.BackButton.onClick(() => {
      const openModal = document.querySelector('.modal-overlay.show');
      const profilePageEl = document.getElementById('userProfileModal');
      const profileOpen = profilePageEl && profilePageEl.style.display === 'block';
      if (openModal) {
        openModal.classList.remove('show');
        updateTelegramBackButton();
      } else if (profileOpen) {
        closeUserProfileModal();
        updateTelegramBackButton();
      } else {
        tg.close();
      }
    });

    // Следим за открытием/закрытием модалок и страницы профиля, чтобы показывать/скрывать BackButton
    const modalObserver = new MutationObserver(updateTelegramBackButton);
    document.querySelectorAll('.modal-overlay').forEach((el) => {
      modalObserver.observe(el, { attributes: true, attributeFilter: ['class'] });
    });
    const profilePageForObserver = document.getElementById('userProfileModal');
    if (profilePageForObserver) {
      modalObserver.observe(profilePageForObserver, { attributes: true, attributeFilter: ['style'] });
    }
  }

  // Обновить видимость кнопки "Назад" Telegram Mini App в зависимости от открытых модалок/страницы профиля
  function updateTelegramBackButton() {
    if (!tg) return;
    const openModal = document.querySelector('.modal-overlay.show');
    const profilePageEl = document.getElementById('userProfileModal');
    const profileOpen = profilePageEl && profilePageEl.style.display === 'block';
    if (openModal || profileOpen) {
      tg.BackButton.show();
    } else {
      tg.BackButton.hide();
    }
  }

  let currentMessagesList = [];
  let currentVideosList = [];
  let currentUserProfile = null;
  let currentProfileTab = 'posts';
  let currentProfileUserMsgs = [];
  let currentVideoFilter = 'Рекомендуем';
  let selectedSuggestCategory = 'Смешные';
  let suggestVideoId = null;
  let suggestVideoTitle = '';
  let suggestVideoPlatform = null;
  let suggestVideoThumb = '';

  const errorToast = document.getElementById('errorToast');
  const statTotalUsersEl = document.getElementById('statTotalUsers');
  const statCommentsCountEl = document.getElementById('statCommentsCount');
  const statVideosCountEl = document.getElementById('statVideosCount');
  const statGamesCountEl = document.getElementById('statGamesCount');

  const gbMessagesContainer = document.getElementById('gbMessages');
  const gbInput = document.getElementById('gbInput');
  const gbSendBtn = document.getElementById('gbSendBtn');
  const sortSelect = document.getElementById('sortSelect');

  const savedDraft = localStorage.getItem('discoragen_gb_draft');
  if (savedDraft && gbInput) {
    gbInput.value = savedDraft;
  }
  if (gbInput) {
    gbInput.addEventListener('input', () => {
      localStorage.setItem('discoragen_gb_draft', gbInput.value);
    });
    gbInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') sendGuestbookMessage();
    });
  }

  if (gbSendBtn) {
    gbSendBtn.addEventListener('click', sendGuestbookMessage);
  }

  // Отправить сообщение в гостевую книгу
  // Антиспам: минимальный интервал между отправкой сообщений в гостевой книге (защита от скриптового спама через UI)
  let lastGbSendAt = 0;
  const GB_SEND_MIN_INTERVAL_MS = 4000;

  function sendGuestbookMessage() {
    const user = auth.currentUser;
    if (!user || !currentUserProfile) {
      showToast('Чтобы писать в гостевой книге, нужно зарегистрироваться или войти в аккаунт', 'error');
      openLoginModal();
      return;
    }

    if (blockedByRestriction('guestbook', 'Написание сообщений в гостевой книге')) return;

    const now = Date.now();
    if (now - lastGbSendAt < GB_SEND_MIN_INTERVAL_MS) {
      showToast(`Не так быстро! Подождите ${Math.ceil((GB_SEND_MIN_INTERVAL_MS - (now - lastGbSendAt)) / 1000)} сек.`, 'error');
      return;
    }

    const text = gbInput.value.trim();
    if (!text) {
      showToast('Введите текст сообщения', 'error');
      return;
    }
    if (text.length > 100) {
      showToast('Сообщение слишком длинное — максимум 100 символов', 'error');
      return;
    }
    if (window.Stickers && !window.Stickers.checkText(text)) return;

    lastGbSendAt = now;
    gbSendBtn.disabled = true;

    db.collection('messages').add({
      userId: user.uid,
      author: currentUserProfile.username,
      avatarUrl: currentUserProfile.avatarUrl || '',
      text: text,
      image: null,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      localTime: Date.now(),
      reactions: {},
      pinned: false
    }).then(() => {
      gbInput.value = '';
      localStorage.removeItem('discoragen_gb_draft');
      gbSendBtn.disabled = false;
    }).catch(err => {
      console.error(err);
      showToast('Ошибка отправки сообщения', 'error');
      gbSendBtn.disabled = false;
    });
  }

  /* ===== КОНФЕТТИ ПРИ УСПЕШНОМ ИЗМЕНЕНИИ ПРОФИЛЯ ===== */
  function showConfettiCelebration() {
    const colors = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#ec4899', '#14b8a6'];
    const container = document.createElement('div');
    container.id = 'confettiContainer';
    document.body.appendChild(container);

    const pieceCount = 90;
    for (let i = 0; i < pieceCount; i++) {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece';
      const color = colors[Math.floor(Math.random() * colors.length)];
      const size = 6 + Math.random() * 6;
      const isCircle = Math.random() > 0.5;
      piece.style.left = (Math.random() * 100) + 'vw';
      piece.style.width = size + 'px';
      piece.style.height = (isCircle ? size : size * 0.4) + 'px';
      piece.style.background = color;
      piece.style.borderRadius = isCircle ? '50%' : '2px';
      piece.style.setProperty('--drift', (Math.random() * 200 - 100) + 'px');
      piece.style.setProperty('--spin', (Math.random() * 720 - 360) + 'deg');
      const duration = 2.2 + Math.random() * 1.6;
      const delay = Math.random() * 0.4;
      piece.style.animationDuration = duration + 's';
      piece.style.animationDelay = delay + 's';
      container.appendChild(piece);
    }

    setTimeout(() => { container.remove(); }, 4200);
  }

  let toastCounter = 0;
  const TOAST_DURATION_MS = 3500; // единственный источник длительности тоста — и для скрытия, и для полоски прогресса
  // Показать всплывающее уведомление (тост). type: 'success' (по умолчанию) или 'error'
  function showToast(message, type) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const isError = type === 'error';
    const icon = isError
      ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>'
      : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';

    const el = document.createElement('div');
    el.className = isError ? 'toast toast-error' : 'toast toast-success';
    el.id = `toast_${++toastCounter}`;
    el.innerHTML = `
      <div class="toast-icon">
        ${icon}
      </div>
      <div class="toast-body">
        <div class="toast-title">${isError ? 'Ошибка' : 'Успешно'}</div>
        <div class="toast-text">${escapeHtml(message)}</div>
      </div>
      <button class="toast-close" title="Закрыть">✕</button>
      <div class="toast-progress"></div>
    `;

    // Полоска прогресса должна идти ровно столько же, сколько тост живёт до скрытия —
    // задаём длительность анимации из той же константы, что и таймер скрытия ниже,
    // чтобы они никогда не расходились.
    const progressEl = el.querySelector('.toast-progress');
    progressEl.style.animationDuration = TOAST_DURATION_MS + 'ms';

    const hide = () => {
      el.classList.remove('show');
      el.classList.add('hide');
      setTimeout(() => el.remove(), 350);
    };

    el.querySelector('.toast-close').addEventListener('click', (e) => {
      e.stopPropagation();
      hide();
    });

    container.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(hide, TOAST_DURATION_MS);
  }
  window.showToast = showToast; // делаем доступной глобально для inline onclick="showToast(...)"

  /* ===== ОВЕРЛЕЙ ЗАГРУЗКИ ДЕЙСТВИЯ (отправка поста / видео) ===== */
  const actionLoaderOverlay = document.getElementById('actionLoaderOverlay');
  const actionLoaderText = document.getElementById('actionLoaderText');
  // Показать оверлей загрузки при выполнении действия
  function showActionLoader(text) {
    if (actionLoaderText) actionLoaderText.textContent = text || 'Загрузка...';
    if (actionLoaderOverlay) actionLoaderOverlay.classList.add('show');
  }
  // Скрыть оверлей загрузки действия
  function hideActionLoader() {
    if (actionLoaderOverlay) actionLoaderOverlay.classList.remove('show');
  }

  /* ===== ЭКРАН ПЕРВОНАЧАЛЬНОЙ ЗАГРУЗКИ САЙТА ===== */
  const initialLoaderOverlay = document.getElementById('initialLoaderOverlay');
  const initialLoaderText = document.getElementById('initialLoaderText');
  const initialLoaderSpinner = document.getElementById('initialLoaderSpinner');
  const initialLoaderRetryBtn = document.getElementById('initialLoaderRetryBtn');
  let initialMessagesLoaded = false;
  let initialVideosLoaded = false;
  let initialAuthResolved = false;
  let initialLoaderHidden = false;

  // Попробовать скрыть начальный экран загрузки, если все данные готовы
  function tryHideInitialLoader() {
    if (initialLoaderHidden) return;
    if (initialMessagesLoaded && initialVideosLoaded && initialAuthResolved && initialLoaderOverlay) {
      initialLoaderHidden = true;
      clearTimeout(slowLoadHintTimeout);
      clearTimeout(stuckLoadTimeout);
      initialLoaderOverlay.classList.add('hide');
      applyStartTabFromUrl();
    }
  }

  // Если загрузка идет дольше обычного (например, из-за VPN или плохой сети),
  // подбадриваем пользователя вместо того, чтобы он думал, что сайт завис
  const slowLoadHintTimeout = setTimeout(() => {
    if (!initialLoaderHidden && initialLoaderText) {
      initialLoaderText.textContent = 'Загрузка занимает больше времени, чем обычно... Проверьте соединение (VPN может замедлять загрузку)';
    }
  }, 6000);

  // Если данные так и не пришли за долгое время — НЕ впускаем пользователя на непрогруженный
  // сайт молча, а честно показываем, что не получилось, и даем кнопку "Обновить страницу"
  const stuckLoadTimeout = setTimeout(() => {
    if (!initialLoaderHidden) {
      if (initialLoaderSpinner) initialLoaderSpinner.style.display = 'none';
      if (initialLoaderText) initialLoaderText.textContent = 'Не удалось загрузить сайт. Проверьте интернет-соединение или VPN и попробуйте снова.';
      if (initialLoaderRetryBtn) initialLoaderRetryBtn.style.display = 'inline-block';
    }
  }, 20000);

  // Проверить, является ли текущий пользователь администратором
  function isAdmin() {
    const user = auth.currentUser;
    return user && user.email && ADMIN_EMAILS.includes(user.email.toLowerCase());
  }

  window.deleteMessage = function(id) {
    if (!isAdmin()) {
      showToast('Недостаточно прав!', 'error');
      return;
    }
    if (confirm('Удалить это сообщение / пост?')) {
      db.collection('messages').doc(id).delete().then(() => {
        showToast('Успешно удалено');
        closeViewPostModal();
      }).catch(err => {
        showToast('Ошибка удаления', 'error');
      });
    }
  };

  // ===================== ЖАЛОБЫ: окно с причиной, кулдаун, защита от спама =====================
  const REPORT_COOLDOWN_MS = 60 * 1000;        // 1 жалоба в минуту
  const REPORT_SPAM_STRIKES = 5;               // столько попыток во время кулдауна = мут за спам
  const REPORT_MUTE_MS = 24 * 60 * 60 * 1000;  // мут на 1 день
  const REPORT_LAST_KEY = 'nexora_report_last';
  const REPORT_STRIKES_KEY = 'nexora_report_strikes';
  const REPORTED_IDS_KEY = 'nexora_reported_ids';
  const REPORT_REASONS = [
    { id: 'spam',  label: 'Спам или реклама' },
    { id: 'abuse', label: 'Оскорбления или травля' },
    { id: 'adult', label: 'Неприемлемый контент (18+)' },
    { id: 'scam',  label: 'Мошенничество или обман' },
    { id: 'other', label: 'Другое' }
  ];

  function lsGetNum(key) { try { return Number(localStorage.getItem(key)) || 0; } catch (e) { return 0; } }
  function lsSet(key, val) { try { localStorage.setItem(key, String(val)); } catch (e) {} }
  function loadReportedIds() {
    try { const a = JSON.parse(localStorage.getItem(REPORTED_IDS_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function rememberReportedId(id) {
    const list = loadReportedIds();
    if (!list.includes(id)) list.push(id);
    while (list.length > 300) list.shift();
    try { localStorage.setItem(REPORTED_IDS_KEY, JSON.stringify(list)); } catch (e) {}
  }

  // Поля для мута «за жалобы»: нельзя писать в гостевой, комментировать и жаловаться на 1 день
  function buildReportMuteFields(reason) {
    const until = Date.now() + REPORT_MUTE_MS;
    const r = { until, reason };
    return { 'restrictions.reports': r, 'restrictions.guestbook': r, 'restrictions.comments': r };
  }

  // Автомут за спам жалобами (применяется к самому пользователю)
  function applyAutoReportMute() {
    const user = auth.currentUser;
    if (!user) return;
    const reason = 'Спам жалобами';
    const fields = buildReportMuteFields(reason);
    if (currentUserProfile) {
      currentUserProfile.restrictions = Object.assign({}, currentUserProfile.restrictions || {}, {
        reports: fields['restrictions.reports'],
        guestbook: fields['restrictions.guestbook'],
        comments: fields['restrictions.comments']
      });
    }
    db.collection('users').doc(user.uid).update(fields).catch(err => console.error('auto mute error:', err));
    lsSet(REPORT_STRIKES_KEY, 0);
    showToast('Вы получили мут на 1 день за спам жалобами: писать в гостевой, комментировать и жаловаться нельзя', 'error');
  }

  window.closeReportModal = function () {
    const o = document.getElementById('reportOverlay');
    if (o) o.remove();
  };

  window.reportMessage = function (id) {
    const user = auth.currentUser;
    if (!user || !currentUserProfile) {
      showToast('Чтобы подать жалобу, войдите в аккаунт', 'error');
      openLoginModal();
      return;
    }
    if (blockedByRestriction('reports', 'Отправка жалоб')) return;

    const msg = (gbLastFullList || []).find(m => m.id === id) || currentMessagesList.find(m => m.id === id);
    if (msg && msg.userId === user.uid) {
      showToast('На своё сообщение жаловаться нельзя', 'error');
      return;
    }
    if (loadReportedIds().includes(id)) {
      showToast('Вы уже отправляли жалобу на это сообщение', 'error');
      return;
    }

    // Кулдаун: 1 жалоба в минуту. Попытки во время кулдауна считаются, много попыток подряд = мут
    const left = REPORT_COOLDOWN_MS - (Date.now() - lsGetNum(REPORT_LAST_KEY));
    if (left > 0) {
      const strikes = lsGetNum(REPORT_STRIKES_KEY) + 1;
      lsSet(REPORT_STRIKES_KEY, strikes);
      if (strikes >= REPORT_SPAM_STRIKES) { applyAutoReportMute(); return; }
      showToast(`Жалобы можно отправлять раз в минуту. Подождите ${Math.ceil(left / 1000)} сек.` +
        (strikes >= 3 ? ' Частые попытки приведут к муту на 1 день.' : ''), 'error');
      return;
    }

    closeReportModal();
    let chosen = '';

    const overlay = document.createElement('div');
    overlay.id = 'reportOverlay';
    overlay.className = 'ni-overlay';
    overlay.innerHTML = `
      <div class="ni-box" role="dialog" aria-modal="true" aria-label="Пожаловаться">
        <div class="ni-head">
          <div class="ni-title">Пожаловаться</div>
          <button type="button" class="ni-close" aria-label="Закрыть">✕</button>
        </div>
        <div class="ni-body">
          <div class="rp-warning"><b>Внимание!</b> Если жалоба окажется необоснованной или вы будете спамить жалобами, вам выдадут <b>мут на 1 день</b>: нельзя будет писать в гостевой, комментировать и отправлять жалобы.</div>
          <div class="ni-label">Причина жалобы</div>
          <div class="ni-options">
            ${REPORT_REASONS.map(r => `
              <label class="ni-opt" data-reason="${r.id}">
                <input type="radio" name="reportReason" value="${r.id}">
                <span class="ni-radio"></span>
                <span>${r.label}</span>
              </label>`).join('')}
          </div>
          <div class="rp-other" style="display:none;">
            <textarea class="rp-textarea" maxlength="300" placeholder="Опишите, что не так (минимум 10 символов)"></textarea>
            <div class="rp-counter">0 / 300</div>
          </div>
          <button type="button" class="ni-submit rp-submit" disabled>Отправить жалобу</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    const submitBtn = overlay.querySelector('.rp-submit');
    const otherBox = overlay.querySelector('.rp-other');
    const textarea = overlay.querySelector('.rp-textarea');
    const counter = overlay.querySelector('.rp-counter');

    function refresh() {
      const detailsOk = chosen !== 'other' || textarea.value.trim().length >= 10;
      submitBtn.disabled = !(chosen && detailsOk);
    }

    overlay.addEventListener('click', e => { if (e.target === overlay) closeReportModal(); });
    overlay.querySelector('.ni-close').onclick = closeReportModal;
    overlay.querySelectorAll('.ni-opt').forEach(opt => {
      opt.addEventListener('click', () => {
        chosen = opt.getAttribute('data-reason');
        overlay.querySelectorAll('.ni-opt').forEach(o => o.classList.toggle('selected', o === opt));
        otherBox.style.display = chosen === 'other' ? 'block' : 'none';
        if (chosen === 'other') textarea.focus();
        refresh();
      });
    });
    textarea.addEventListener('input', () => {
      counter.textContent = `${textarea.value.length} / 300`;
      refresh();
    });

    submitBtn.onclick = () => {
      if (submitBtn.disabled) return;
      // повторная проверка кулдауна (на случай двух вкладок)
      if (Date.now() - lsGetNum(REPORT_LAST_KEY) < REPORT_COOLDOWN_MS) {
        showToast('Жалобы можно отправлять раз в минуту', 'error');
        return;
      }
      const reasonObj = REPORT_REASONS.find(r => r.id === chosen);
      const details = chosen === 'other' ? textarea.value.trim() : '';
      submitBtn.disabled = true;
      db.collection('reports').add({
        messageId: id,
        reporterId: currentUserProfile.username || (user.displayName || 'Гость'),
        reporterUid: user.uid,
        reason: chosen,
        reasonLabel: reasonObj ? reasonObj.label : chosen,
        details: details,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(() => {
        lsSet(REPORT_LAST_KEY, Date.now());
        lsSet(REPORT_STRIKES_KEY, 0);
        rememberReportedId(id);
        closeReportModal();
        showToast('Жалоба успешно отправлена модераторам!');
      }).catch(err => {
        console.error(err);
        submitBtn.disabled = false;
        showToast('Ошибка отправки жалобы', 'error');
      });
    };
  };

  // Меню «⋮» у сообщения гостевой книги: закрепить / пожаловаться / удалить
  window.openGbMessageMenu = function (ev, msgId) {
    ev.stopPropagation();
    ev.preventDefault();
    const btn = ev.currentTarget;
    const wasOpen = btn.classList.contains('active');
    closePostMenu();
    if (wasOpen) return;

    document.querySelectorAll('.emoji-picker-popup.show, .comment-emoji-popup.show').forEach(p => p.classList.remove('show'));
    if (window.Stickers) window.Stickers.close();

    const msg = (gbLastFullList || []).find(m => m.id === msgId) || currentMessagesList.find(m => m.id === msgId);
    if (!msg) return;
    const admin = isAdmin();
    const isOwn = !!(auth.currentUser && msg.userId === auth.currentUser.uid);
    const pinned = isMsgPinned(msg);

    const ICON_PIN = '<svg viewBox="0 0 24 24"><path d="M12 22s7-7.58 7-12A7 7 0 0 0 5 10c0 4.42 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>';
    const ICON_FLAG = '<svg viewBox="0 0 24 24"><path d="M4 21V4"/><path d="M4 4h14l-2.5 4L18 12H4"/></svg>';
    const ICON_TRASH = '<svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/></svg>';

    const items = [];
    if (admin) {
      items.push({ act: 'pin', icon: ICON_PIN, label: pinned ? 'Открепить' : 'Закрепить' });
    } else if (isOwn && pinned) {
      items.push({ act: 'selfunpin', icon: ICON_PIN, label: 'Открепить' });
    } else if (isOwn && !pinned && canSelfPin()) {
      const tier = getNexoraSubscriptionTier(currentUserProfile || {});
      items.push({ act: 'selfpin', icon: ICON_PIN, label: 'Закрепить', hint: tier === 'premium' ? 'До 3 публикаций' : '1 публикация' });
    }
    if (!isOwn) items.push({ act: 'report', icon: ICON_FLAG, label: 'Пожаловаться', danger: true });
    if (admin) items.push({ act: 'delete', icon: ICON_TRASH, label: 'Удалить', danger: true, sep: true });
    if (!items.length) return;

    const menu = document.createElement('div');
    menu.id = 'postMenu';
    menu.className = 'post-menu';
    menu.onclick = e => e.stopPropagation();
    menu.innerHTML = items.map(it =>
      (it.sep ? '<div class="post-menu-sep"></div>' : '') +
      `<button type="button" class="post-menu-item${it.danger ? ' danger' : ''}" data-act="${it.act}">${it.icon}<span>${it.label}${it.hint ? `<small>${it.hint}</small>` : ''}</span></button>`
    ).join('');
    document.body.appendChild(menu);
    btn.classList.add('active');

    const r = btn.getBoundingClientRect();
    const mw = menu.offsetWidth, mh = menu.offsetHeight;
    const left = Math.min(Math.max(8, r.right - mw), window.innerWidth - mw - 8);
    let top = r.bottom + 6;
    if (top + mh > window.innerHeight - 8) top = Math.max(8, r.top - mh - 6);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';

    menu.querySelectorAll('.post-menu-item').forEach(item => {
      item.onclick = () => {
        const act = item.getAttribute('data-act');
        closePostMenu();
        if (act === 'pin') togglePinMessage(msgId, pinned);
        else if (act === 'selfpin') selfPinMessage(msgId);
        else if (act === 'selfunpin') db.collection('messages').doc(msgId).update({ pinned: false, pinnedUntil: null }).then(() => { const cached=currentMessagesList.find(m=>m.id===msgId); if(cached){cached.pinned=false;cached.pinnedUntil=null;} showToast('Публикация откреплена'); sortAndRender(); }).catch(err=>{console.error(err);showToast('Не удалось открепить публикацию','error');});
        else if (act === 'report') reportMessage(msgId);
        else if (act === 'delete') deleteMessage(msgId);
      };
    });
  };

  let currentReportsList = [];

  // Загрузить список жалоб на сообщения
  function fetchReports() {
    const container = document.getElementById('reportsListContainer');
    const bulkActions = document.getElementById('reportsBulkActions');
    container.innerHTML = '<div style="color: var(--muted); text-align: center; padding: 20px;">Загрузка жалоб...</div>';
    if (bulkActions) bulkActions.style.display = 'none';
    currentReportsList = [];

    db.collection('reports').get().then(snapshot => {
      container.innerHTML = '';
      if (snapshot.empty) {
        container.innerHTML = '<div style="color: var(--muted); text-align: center; padding: 20px;">Нет активных жалоб 👍</div>';
        return;
      }

      let hasMessageReports = false;

      snapshot.forEach(doc => {
        const report = doc.data();
        const reportId = doc.id;

        if (report.type === 'donation') {
          const div = document.createElement('div');
          div.style.cssText = 'background: rgba(250, 204, 21, 0.06); border: 1px solid rgba(250, 204, 21, 0.3); border-radius: 8px; padding: 12px; display: flex; flex-direction: column; gap: 8px;';
          div.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: var(--muted);">
              <span>Заявка на донат</span>
              <span>От: <strong style="color: var(--accent);">${escapeHtml(report.reporterId)}</strong></span>
            </div>
            <div style="background: var(--input-bg); padding: 8px 12px; border-radius: 6px; font-size: 13.5px; color: var(--text);">
              Никнейм для топа: <b>${escapeHtml(report.displayName)}</b><br>
              Заявленная сумма: <b>${escapeHtml(String(report.amount))} ₽</b>
            </div>
            <div style="font-size: 11px; color: var(--muted);">Проверьте поступление на счёт вручную перед подтверждением.</div>
            <div style="display: flex; gap: 8px; justify-content: flex-end; margin-top: 4px;">
              <button class="reaction-btn" style="color: var(--danger); border-color: rgba(239,68,68,0.3);" onclick="dismissReport('${reportId}')">Отклонить</button>
              <button class="reaction-btn" style="color: #16a34a; border-color: rgba(22,163,74,0.3);" onclick="approveDonation('${reportId}', '${escapeHtml(report.displayName).replace(/'/g, "\\'")}', ${Number(report.amount) || 0})">Подтвердить и добавить в топ</button>
            </div>
          `;
          container.appendChild(div);
          return;
        }

        if (report.type === 'subscription') {
          const isPremiumReq = report.tier === 'premium';
          const div = document.createElement('div');
          div.style.cssText = `background: rgba(250, 204, 21, 0.06); border: 1px solid ${isPremiumReq ? 'rgba(250,204,21,0.45)' : 'rgba(59,130,246,0.35)'}; border-radius: 8px; padding: 12px; display: flex; flex-direction: column; gap: 8px;`;
          div.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: var(--muted);">
              <span>${isPremiumReq ? 'Заявка на PREMIUM' : '✓ Заявка на LITE'}</span>
              <span>От: <strong style="color: var(--accent);">${escapeHtml(report.username || 'Пользователь')}</strong></span>
            </div>
            <div style="background: var(--input-bg); padding: 8px 12px; border-radius: 6px; font-size: 13.5px; color: var(--text);">
              Тариф: <b>${isPremiumReq ? 'Premium' : 'Lite'}</b><br>
              Заявленная сумма: <b>${escapeHtml(String(report.amount))} ₽</b>
            </div>
            <div style="font-size: 11px; color: var(--muted);">Проверьте поступление на счёт вручную перед подтверждением.</div>
            <div style="display: flex; gap: 8px; justify-content: flex-end; margin-top: 4px;">
              <button class="reaction-btn" style="color: var(--danger); border-color: rgba(239,68,68,0.3);" onclick="dismissReport('${reportId}')">Отклонить</button>
              <button class="reaction-btn" style="color: #16a34a; border-color: rgba(22,163,74,0.3);" onclick="approveSubscription('${reportId}', '${report.userId}', '${report.tier}')">Подтвердить и активировать</button>
            </div>
          `;
          container.appendChild(div);
          return;
        }

        hasMessageReports = true;
        currentReportsList.push({ reportId, messageId: report.messageId });
        db.collection('messages').doc(report.messageId).get().then(msgDoc => {
          const msgData = msgDoc.exists ? msgDoc.data() : { text: 'Сообщение было удалено', author: 'Неизвестно' };
          const authorSub = msgData.userId ? premiumUsersMap[msgData.userId] : null;
          const isPriorityAuthor = authorSub && authorSub.subTier === 'premium';
          const div = document.createElement('div');
          div.style.cssText = `background: rgba(150,150,150,0.05); border: 1px solid ${isPriorityAuthor ? 'rgba(250,204,21,0.5)' : 'var(--card-border)'}; border-radius: 8px; padding: 12px; display: flex; flex-direction: column; gap: 8px;`;
          div.innerHTML = `
            ${isPriorityAuthor ? '<div style="display:flex; align-items:center; gap:5px; font-size: 11px; font-weight: 700; color: #facc15;"><svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M3 18h18l1.2-9-5.2 4-3-6-3 6-5.2-4L3 18z"/></svg>PREMIUM-АВТОР · приоритетная проверка</div>' : ''}
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: var(--muted);">
              <span>Автор: <strong style="color: var(--text);">${escapeHtml(msgData.author)}</strong></span>
              <span>Репорт от: <strong style="color: var(--accent);">${escapeHtml(report.reporterId)}</strong></span>
            </div>
            ${report.reasonLabel ? `<div style="font-size: 12.5px; color: var(--muted);">Причина: <strong style="color: var(--text);">${escapeHtml(report.reasonLabel)}</strong>${report.details ? ' — ' + escapeHtml(report.details) : ''}</div>` : ''}
            <div style="background: var(--input-bg); padding: 8px 12px; border-radius: 6px; font-size: 13.5px; color: var(--text);">
              "${escapeHtml(msgData.text)}"
            </div>
            <div style="display: flex; gap: 8px; justify-content: flex-end; margin-top: 4px;">
              <button class="reaction-btn" style="color: var(--danger); border-color: rgba(239,68,68,0.3);" onclick="deleteReportedMessage('${reportId}', '${report.messageId}')">Удалить</button>
              <button class="reaction-btn" onclick="nxHidePost('${escapeHtml(report.messageId)}', true)">Скрыть пост</button>
              ${msgData.userId ? `<button class="reaction-btn" style="color: var(--danger);" onclick="nxBanAuthor('${escapeHtml(msgData.userId)}')">Забанить автора</button>` : ''}
              ${report.reporterUid ? `<button class="reaction-btn" style="color: #f59e0b; border-color: rgba(245,158,11,0.4);" onclick="dismissReportWithMute('${reportId}', '${escapeHtml(report.reporterUid)}')" title="Жалоба необоснованная: закрыть и выдать жалобщику мут на 1 день">Необоснованная: мут жалобщику</button>` : ''}
              <button class="reaction-btn" onclick="dismissReport('${reportId}')">Закрыть жалобу</button>
            </div>
          `;
          // Жалобы на публикации Premium-пользователей поднимаются в начало списка —
          // это и есть их привилегия "Приоритетная модерация ваших сообщений"
          if (isPriorityAuthor) {
            container.prepend(div);
          } else {
            container.appendChild(div);
          }
        });
      });

      if (bulkActions) bulkActions.style.display = hasMessageReports ? 'flex' : 'none';
    }).catch(err => {
      container.innerHTML = '<div style="color: var(--danger); text-align: center; padding: 20px;">Ошибка загрузки жалоб</div>';
    });
  }

  window.approveDonation = function(reportId, displayName, amount) {
    if (!isAdmin()) return;
    if (!confirm(`Вы проверили в банке — деньги от "${displayName}" (${amount} ₽) действительно поступили?`)) return;

    db.collection('topDonators').add({
      displayName: displayName,
      amount: amount,
      approvedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
      return db.collection('reports').doc(reportId).delete();
    }).then(() => {
      showToast('Донат подтверждён и добавлен в топ-донатеров!');
      fetchReports();
    }).catch(err => {
      console.error(err);
      showToast('Ошибка подтверждения доната', 'error');
    });
  };

  window.adminGiftFromSubModal = function(tier) {
    if (!isAdmin()) return;
    const query = prompt(`Никнейм или email пользователя, которому подарить тариф "${tier === 'premium' ? 'Premium' : 'Lite'}":`);
    if (!query) return;
    const q = query.trim().toLowerCase();
    if (!q) return;

    primaryDb.collection('users').get().then(snapshot => {
      let matched = [];
      snapshot.forEach(doc => {
        const u = doc.data();
        if ((u.username || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)) {
          matched.push({ id: doc.id, ...u });
        }
      });

      if (matched.length === 0) {
        showToast('Пользователь не найден', 'error');
        return;
      }
      if (matched.length > 1) {
        showToast(`Найдено ${matched.length} пользователей — уточните запрос или используйте панель жалоб`, 'error');
        return;
      }

      const target = matched[0];
      if (!confirm(`Подарить тариф "${tier}" пользователю "${target.username || target.email}" на 30 дней?`)) return;

      const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;
      primaryDb.collection('users').doc(target.id).update({
        subTier: tier,
        subExpiresAt: expiresAt
      }).then(() => {
        showToast(`Тариф "${tier}" подарен пользователю ${target.username || target.email}!`);
      }).catch(err => {
        console.error(err);
        showToast('Ошибка выдачи подписки', 'error');
      });
    }).catch(err => {
      console.error(err);
      showToast('Ошибка поиска пользователя', 'error');
    });
  };

  window.adminSearchSubUsers = function() {
    if (!isAdmin()) return;
    const resultsBox = document.getElementById('subAdminResults');
    const query = document.getElementById('subAdminSearchInput').value.trim().toLowerCase();
    if (!query) {
      resultsBox.innerHTML = '<div style="color: var(--muted); font-size: 12.5px; text-align:center; padding: 8px;">Введите никнейм или email для поиска</div>';
      return;
    }
    resultsBox.innerHTML = '<div style="color: var(--muted); font-size: 12.5px; text-align:center; padding: 8px;">Поиск...</div>';

    primaryDb.collection('users').get().then(snapshot => {
      let matched = [];
      snapshot.forEach(doc => {
        const u = doc.data();
        if ((u.username || '').toLowerCase().includes(query) || (u.email || '').toLowerCase().includes(query)) {
          matched.push({ id: doc.id, ...u });
        }
      });

      if (matched.length === 0) {
        resultsBox.innerHTML = '<div style="color: var(--muted); font-size: 12.5px; text-align:center; padding: 8px;">Никого не найдено</div>';
        return;
      }

      resultsBox.innerHTML = '';
      matched.slice(0, 15).forEach(u => {
        const activeTier = (u.subTier && u.subExpiresAt && u.subExpiresAt > Date.now()) ? u.subTier : null;
        const statusStr = activeTier === 'premium' ? 'Premium' : (activeTier === 'lite' ? '✓ Lite' : 'Нет подписки');
        const row = document.createElement('div');
        row.style.cssText = 'background: var(--input-bg); border: 1px solid var(--card-border); border-radius: 8px; padding: 10px; display:flex; flex-direction:column; gap:6px;';
        row.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; font-size: 13px;">
            <strong>${escapeHtml(u.username || u.email || u.id)}</strong>
            <span style="color: var(--muted); font-size: 11.5px;">${statusStr}</span>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button class="reaction-btn" style="font-size:11.5px; color:#3b82f6; border-color: rgba(59,130,246,0.3);" onclick="adminGrantSub('${u.id}', 'lite')">Дать Lite (30 дн.)</button>
            <button class="reaction-btn" style="font-size:11.5px; color:#facc15; border-color: rgba(250,204,21,0.4);" onclick="adminGrantSub('${u.id}', 'premium')">Дать Premium (30 дн.)</button>
            ${activeTier ? `<button class="reaction-btn" style="font-size:11.5px; color: var(--danger); border-color: rgba(239,68,68,0.3);" onclick="adminRevokeSub('${u.id}')">Забрать подписку</button>` : ''}
          </div>
        `;
        resultsBox.appendChild(row);
      });
    }).catch(err => {
      console.error(err);
      resultsBox.innerHTML = '<div style="color: var(--danger); font-size: 12.5px; text-align:center; padding: 8px;">Ошибка поиска</div>';
    });
  };

  window.adminGrantSub = function(userId, tier) {
    if (!isAdmin()) return;
    if (!confirm(`Выдать тариф "${tier}" этому пользователю на 30 дней?`)) return;
    const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;
    primaryDb.collection('users').doc(userId).update({
      subTier: tier,
      subExpiresAt: expiresAt
    }).then(() => {
      showToast('Подписка выдана!');
      adminSearchSubUsers();
    }).catch(err => {
      console.error(err);
      showToast('Ошибка выдачи подписки', 'error');
    });
  };

  window.adminRevokeSub = function(userId) {
    if (!isAdmin()) return;
    if (!confirm('Забрать подписку у этого пользователя?')) return;
    primaryDb.collection('users').doc(userId).update({
      subTier: firebase.firestore.FieldValue.delete(),
      subExpiresAt: firebase.firestore.FieldValue.delete()
    }).then(() => {
      showToast('Подписка отозвана!');
      adminSearchSubUsers();
    }).catch(err => {
      console.error(err);
      showToast('Ошибка отзыва подписки', 'error');
    });
  };

  /* ===== БАНЫ И ТАЙМАУТЫ =====
     Модель данных в users/{uid}:
       banned: true|false            — перма-бан, блокирует доступ ко всему сайту
       banReason: string (опц.)      — причина перма-бана, показывается пользователю
       bannedAt: timestamp (опц.)    — когда был выдан бан
       telegramId: number (опц.)     — при бане/разбане аккаунта с этим полем бан
                                        автоматически применяется/снимается у ВСЕХ
                                        документов с тем же telegramId (см.
                                        propagateTelegramBan) — это нужно, т.к. один и
                                        тот же Telegram-аккаунт на разных устройствах
                                        создаёт отдельный анонимный Firebase-документ
                                        (см. комментарий у ВХОД ЧЕРЕЗ TELEGRAM ниже)
       restrictions: {
         guestbook: { until: <мс>, reason?: string },  — таймаут на сообщения в гостевой книге
         media:     { until: <мс>, reason?: string },  — таймаут на публикацию фото/видео
         comments:  { until: <мс>, reason?: string }   — таймаут на комментарии
       }
  */
  const BAN_RESTRICTION_LABELS = { guestbook: 'Гостевая книга', media: 'Фото/видео', comments: 'Комментарии', reports: 'Жалобы' };
  const BAN_DURATION_OPTIONS = [
    { ms: 60 * 1000, label: '1 минута' },
    { ms: 10 * 60 * 1000, label: '10 минут' },
    { ms: 7 * 24 * 60 * 60 * 1000, label: 'Неделя' },
    { ms: 30 * 24 * 60 * 60 * 1000, label: 'Месяц' },
    { ms: 365 * 24 * 60 * 60 * 1000, label: 'Год' }
  ];

  // Форматирует оставшееся время таймаута в человекочитаемый вид
  function formatDurationLeft(ms) {
    if (ms <= 0) return '0 сек.';
    if (ms < 60 * 1000) return Math.ceil(ms / 1000) + ' сек.';
    if (ms < 60 * 60 * 1000) return Math.ceil(ms / (60 * 1000)) + ' мин.';
    if (ms < 24 * 60 * 60 * 1000) return Math.ceil(ms / (60 * 60 * 1000)) + ' ч.';
    return Math.ceil(ms / (24 * 60 * 60 * 1000)) + ' дн.';
  }

  // Вернуть активное ограничение указанной категории для текущего пользователя (или null)
  function getActiveRestriction(category) {
    if (!currentUserProfile || !currentUserProfile.restrictions) return null;
    const r = currentUserProfile.restrictions[category];
    if (r && r.until && r.until > Date.now()) return r;
    return null;
  }

  // Проверка перед действием: если категория заблокирована таймаутом — показать тост и вернуть true
  function blockedByRestriction(category, actionLabel) {
    if (currentUserProfile && currentUserProfile.banned) {
      showToast('Ваш аккаунт заблокирован администратором', 'error');
      return true;
    }
    const r = getActiveRestriction(category);
    if (!r) return false;
    const left = formatDurationLeft(r.until - Date.now());
    showToast(`${actionLabel} временно недоступно (таймаут). Осталось: ${left}${r.reason ? ' — ' + r.reason : ''}`, 'error');
    return true;
  }

  window.adminSearchBanUsers = function() {
    if (!isAdmin()) return;
    const resultsBox = document.getElementById('banAdminResults');
    const query = document.getElementById('banAdminSearchInput').value.trim().toLowerCase();
    if (!query) {
      resultsBox.innerHTML = '<div style="color: var(--muted); font-size: 12.5px; text-align:center; padding: 8px;">Введите никнейм или email для поиска</div>';
      return;
    }
    resultsBox.innerHTML = '<div style="color: var(--muted); font-size: 12.5px; text-align:center; padding: 8px;">Поиск...</div>';

    primaryDb.collection('users').get().then(snapshot => {
      let matched = [];
      snapshot.forEach(doc => {
        const u = doc.data();
        if ((u.username || '').toLowerCase().includes(query) || (u.email || '').toLowerCase().includes(query)) {
          matched.push({ id: doc.id, ...u });
        }
      });

      if (matched.length === 0) {
        resultsBox.innerHTML = '<div style="color: var(--muted); font-size: 12.5px; text-align:center; padding: 8px;">Никого не найдено</div>';
        return;
      }

      resultsBox.innerHTML = '';
      matched.slice(0, 15).forEach(u => resultsBox.appendChild(buildBanUserRow(u)));
    }).catch(err => {
      console.error(err);
      resultsBox.innerHTML = '<div style="color: var(--danger); font-size: 12.5px; text-align:center; padding: 8px;">Ошибка поиска</div>';
    });
  };

  // Форматирует timestamp/Firestore Timestamp в человекочитаемую дату
  function formatBanDate(ts) {
    if (!ts) return '';
    const d = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  // Построить карточку пользователя в панели банов (статус + элементы управления)
  function buildBanUserRow(u) {
    const now = Date.now();
    const restrictions = u.restrictions || {};
    const durationSelectId = `banDuration_${u.id}`;
    const reasonInputId = `banReason_${u.id}`;
    const tgId = u.telegramId || '';

    let statusHtml = '';
    if (u.banned) {
      const dateStr = formatBanDate(u.bannedAt);
      statusHtml += `<div style="color: var(--danger); font-weight:700; font-size:12px; display:flex; flex-direction:column; gap:2px;">
        <span>ПЕРМА-БАН${dateStr ? ' · ' + dateStr : ''}</span>
        ${u.banReason ? `<span style="font-weight:500; color: var(--text); font-size:11.5px;">Причина: ${escapeHtml(u.banReason)}</span>` : `<span style="font-weight:500; color: var(--muted); font-size:11.5px;">Причина не указана</span>`}
        ${tgId ? `<span style="font-weight:500; color: var(--muted); font-size:11px;">Бан также действует на все устройства этого Telegram-аккаунта</span>` : ''}
      </div>`;
    }
    Object.keys(BAN_RESTRICTION_LABELS).forEach(cat => {
      const r = restrictions[cat];
      if (r && r.until && r.until > now) {
        statusHtml += `<div style="color:#f59e0b; font-size:11.5px; display:flex; align-items:center; gap:6px;">⏳ ${BAN_RESTRICTION_LABELS[cat]}: ещё ${formatDurationLeft(r.until - now)}
          <a href="#" onclick="event.preventDefault(); adminRemoveRestriction('${u.id}','${cat}')" style="color: var(--danger);">[снять]</a></div>`;
      }
    });

    const durationOptionsHtml = BAN_DURATION_OPTIONS.map(opt => `<option value="${opt.ms}">${opt.label}</option>`).join('');

    const row = document.createElement('div');
    row.style.cssText = 'background: var(--input-bg); border: 1px solid var(--card-border); border-radius: 10px; padding: 12px; display:flex; flex-direction:column; gap:8px;';
    row.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; font-size: 13px;">
        <strong>${escapeHtml(u.username || u.email || u.id)}</strong>
        ${tgId ? `<span style="font-size:11px; color: var(--muted);">Telegram</span>` : ''}
      </div>
      ${statusHtml}
      <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
        <select id="${durationSelectId}" style="background: var(--input-bg); border: 1px solid var(--card-border); border-radius:6px; padding:6px 6px; color: var(--text); font-family: 'Onest', sans-serif; font-size: 11.5px; outline:none;">
          ${durationOptionsHtml}
        </select>
        <button class="reaction-btn" style="font-size:11px;" onclick="adminApplyRestriction('${u.id}','guestbook','${durationSelectId}')">Гостевая</button>
        <button class="reaction-btn" style="font-size:11px;" onclick="adminApplyRestriction('${u.id}','media','${durationSelectId}')">Медиа</button>
        <button class="reaction-btn" style="font-size:11px;" onclick="adminApplyRestriction('${u.id}','comments','${durationSelectId}')">Комменты</button>
      </div>
      <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
        ${u.banned
          ? `<button class="reaction-btn" style="font-size:11.5px; color:#22c55e; border-color: rgba(34,197,94,0.4);" onclick="adminUnbanUser('${u.id}','${tgId}')">Разбанить</button>`
          : `<input type="text" id="${reasonInputId}" placeholder="Причина бана (необязательно)" style="flex:1; min-width:140px; background: var(--input-bg); border: 1px solid var(--card-border); border-radius:6px; padding:7px 8px; color: var(--text); font-family: 'Onest', sans-serif; font-size: 11.5px; outline:none;">
             <button class="reaction-btn" style="font-size:11.5px; color: var(--danger); border-color: rgba(239,68,68,0.4);" onclick="adminPermaBanUser('${u.id}','${reasonInputId}','${tgId}')">Перма-бан (навсегда)</button>`}
      </div>
    `;
    return row;
  }

  // Выдать таймаут на конкретную категорию действий
  window.adminApplyRestriction = function(userId, category, durationSelectId) {
    if (!isAdmin()) return;
    const select = document.getElementById(durationSelectId);
    if (!select) return;
    const durationMs = parseInt(select.value, 10);
    const label = select.options[select.selectedIndex].text;
    const catLabel = BAN_RESTRICTION_LABELS[category] || category;
    if (!confirm(`Выдать таймаут "${label}" на категорию "${catLabel}"?`)) return;

    primaryDb.collection('users').doc(userId).update({
      [`restrictions.${category}`]: { until: Date.now() + durationMs }
    }).then(() => {
      showToast('⏳ Таймаут выдан!');
      adminSearchBanUsers();
    }).catch(err => {
      console.error(err);
      showToast('Ошибка выдачи таймаута', 'error');
    });
  };

  // Снять активный таймаут с категории
  window.adminRemoveRestriction = function(userId, category) {
    if (!isAdmin()) return;
    if (!confirm('Снять таймаут с этой категории?')) return;
    primaryDb.collection('users').doc(userId).update({
      [`restrictions.${category}`]: firebase.firestore.FieldValue.delete()
    }).then(() => {
      showToast('Таймаут снят!');
      adminSearchBanUsers();
    }).catch(err => {
      console.error(err);
      showToast('Ошибка снятия таймаута', 'error');
    });
  };

  // Один и тот же Telegram-аккаунт создаёт ОТДЕЛЬНЫЙ документ users/{uid} на каждом
  // новом устройстве/браузере (см. комментарий у "ВХОД ЧЕРЕЗ TELEGRAM" ниже — сайт не
  // может server-side связать эти документы в один, т.к. нет своего сервера авторизации).
  // Поэтому бан/разбан ОДНОГО документа с telegramId нужно применять сразу ко ВСЕМ
  // документам с тем же telegramId — иначе пользователь просто заходит с другого
  // устройства/через повторный вход в Telegram и бан не действует.
  function propagateTelegramBan(telegramId, banned, reason, excludeUserId) {
    // telegramId хранится в Firestore как Number, а сюда часто приходит строкой
    // (из onclick-атрибутов) — нормализуем, иначе where(...) ничего не найдёт.
    const tgIdNum = Number(telegramId);
    if (!telegramId || isNaN(tgIdNum)) return Promise.resolve();
    return primaryDb.collection('users').where('telegramId', '==', tgIdNum).get().then(snapshot => {
      const batch = primaryDb.batch();
      let count = 0;
      snapshot.forEach(doc => {
        if (doc.id === excludeUserId) return;
        const payload = banned
          ? { banned: true, bannedAt: firebase.firestore.FieldValue.serverTimestamp() }
          : { banned: false, banReason: firebase.firestore.FieldValue.delete() };
        if (banned) {
          if (reason) payload.banReason = reason; else payload.banReason = firebase.firestore.FieldValue.delete();
        }
        batch.update(doc.ref, payload);
        count++;
      });
      return count > 0 ? batch.commit() : Promise.resolve();
    }).catch(err => {
      console.error('Ошибка синхронизации бана Telegram-аккаунта на других устройствах:', err);
    });
  }

  // Перма-бан: пользователь больше не сможет заходить на сайт, пока его не разбанят
  window.adminPermaBanUser = function(userId, reasonInputId, telegramId) {
    if (!isAdmin()) return;
    const reasonInput = reasonInputId ? document.getElementById(reasonInputId) : null;
    const reason = reasonInput ? reasonInput.value.trim() : '';
    const confirmMsg = 'Забанить этого пользователя навсегда?' + (reason ? '\nПричина: ' + reason : '') + '\nОн не сможет заходить на сайт, пока вы его не разбаните.';
    if (!confirm(confirmMsg)) return;

    const payload = { banned: true, bannedAt: firebase.firestore.FieldValue.serverTimestamp() };
    if (reason) payload.banReason = reason; else payload.banReason = firebase.firestore.FieldValue.delete();

    primaryDb.collection('users').doc(userId).update(payload).then(() => {
      return propagateTelegramBan(telegramId, true, reason, userId);
    }).then(() => {
      showToast('Пользователь забанен!');
      adminSearchBanUsers();
    }).catch(err => {
      console.error(err);
      showToast('Ошибка бана пользователя', 'error');
    });
  };

  // Снять перма-бан
  window.adminUnbanUser = function(userId, telegramId) {
    if (!isAdmin()) return;
    if (!confirm('Разбанить этого пользователя?' + (telegramId ? ' Бан будет снят со всех устройств этого Telegram-аккаунта.' : ''))) return;
    primaryDb.collection('users').doc(userId).update({
      banned: false,
      banReason: firebase.firestore.FieldValue.delete()
    }).then(() => {
      return propagateTelegramBan(telegramId, false, '', userId);
    }).then(() => {
      showToast('Пользователь разбанен!');
      adminSearchBanUsers();
    }).catch(err => {
      console.error(err);
      showToast('Ошибка разбана пользователя', 'error');
    });
  };

  // Показать/скрыть полноэкранный блокирующий оверлей для забаненного пользователя
  function showBanOverlay(reason, bannedAt) {
    const overlay = document.getElementById('banOverlay');
    if (!overlay) return;
    const reasonEl = document.getElementById('banOverlayReason');
    if (reasonEl) {
      if (reason) {
        reasonEl.textContent = 'Причина: ' + reason;
        reasonEl.style.display = 'block';
      } else {
        reasonEl.textContent = '';
        reasonEl.style.display = 'none';
      }
    }
    const dateEl = document.getElementById('banOverlayDate');
    if (dateEl) {
      const dateStr = formatBanDate(bannedAt);
      if (dateStr) {
        dateEl.textContent = 'Дата блокировки: ' + dateStr;
        dateEl.style.display = 'block';
      } else {
        dateEl.textContent = '';
        dateEl.style.display = 'none';
      }
    }
    overlay.classList.add('show');
  }
  // Скрыть оверлей бана/таймаута
  function hideBanOverlay() {
    const overlay = document.getElementById('banOverlay');
    if (overlay) overlay.classList.remove('show');
  }

  // Слушатель бана в реальном времени: следит за документом текущего пользователя
  // и мгновенно показывает/скрывает блокирующий оверлей при изменении статуса админом.
  //
  // ВАЖНО: если onSnapshot по какой-то причине обрывается с ошибкой (потеря сети,
  // временный сбой прав доступа и т.п.), Firestore НЕ переподключает слушатель сам —
  // раньше это могло приводить к тому, что после разбана оверлей не пропадал, пока
  // страница не будет перезагружена вручную. Теперь при ошибке слушатель
  // переподключается автоматически, а также раз в 30 секунд статус бана
  // подстраховочно перепроверяется обычным (не realtime) запросом.
  let banWatcherUnsub = null;
  let banWatcherRetryTimer = null;
  let banWatcherFallbackTimer = null;
  // Запустить realtime-слежение за баном для пользователя (см. пояснение выше)
  function startBanWatcher(user) {
    if (banWatcherUnsub) { banWatcherUnsub(); banWatcherUnsub = null; }
    if (banWatcherRetryTimer) { clearTimeout(banWatcherRetryTimer); banWatcherRetryTimer = null; }
    if (banWatcherFallbackTimer) { clearInterval(banWatcherFallbackTimer); banWatcherFallbackTimer = null; }
    if (!user) { hideBanOverlay(); return; }

    const watchDb = db;
    const watchUid = user.uid;
    const myEpoch = authEpoch;

    // Применить полученные данные о бане: обновить профиль и показать/скрыть оверлей
    function applyBanData(data) {
      if (myEpoch !== authEpoch) return; // пользователь уже сменился/переключился
      if (currentUserProfile) {
        currentUserProfile.banned = !!data.banned;
        currentUserProfile.banReason = data.banReason || '';
        currentUserProfile.restrictions = data.restrictions || {};
      }
      if (data.banned) {
        showBanOverlay(data.banReason, data.bannedAt);
      } else {
        hideBanOverlay();
      }
    }

    // Подписаться на onSnapshot документа пользователя (с автопереподключением при ошибке)
    function subscribe() {
      banWatcherUnsub = watchDb.collection('users').doc(watchUid).onSnapshot(doc => {
        if (myEpoch !== authEpoch) return;
        if (!doc.exists) return;
        applyBanData(doc.data());
      }, err => {
        console.error('Ошибка слежения за баном, переподключаюсь через 5 сек.:', err);
        if (myEpoch !== authEpoch) return;
        banWatcherUnsub = null;
        banWatcherRetryTimer = setTimeout(subscribe, 5000);
      });
    }
    subscribe();

    // Подстраховка на случай, если realtime-слушатель молча перестал получать
    // обновления (например, из-за офлайн-кэша) — раз в 30 сек. сверяем статус напрямую.
    banWatcherFallbackTimer = setInterval(() => {
      if (myEpoch !== authEpoch) { clearInterval(banWatcherFallbackTimer); return; }
      watchDb.collection('users').doc(watchUid).get({ source: 'server' }).then(doc => {
        if (myEpoch !== authEpoch || !doc.exists) return;
        applyBanData(doc.data());
      }).catch(() => {});
    }, 30000);
  }
  /* ===== /БАНЫ И ТАЙМАУТЫ ===== */

  window.approveSubscription = function(reportId, userId, tier) {
    if (!isAdmin()) return;
    if (!confirm(`Подтвердить оплату и активировать тариф "${tier}" пользователю?`)) return;

    const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000; // 30 дней
    db.collection('users').doc(userId).update({
      subTier: tier,
      subExpiresAt: expiresAt
    }).then(() => {
      return db.collection('reports').doc(reportId).delete();
    }).then(() => {
      showToast('Подписка активирована на 30 дней!');
      fetchReports();
    }).catch(err => {
      console.error(err);
      showToast('Ошибка активации подписки', 'error');
    });
  };

  window.approveAllReports = function() {
    if (!isAdmin()) return;
    if (currentReportsList.length === 0) return;
    if (!confirm(`Одобрить все жалобы (${currentReportsList.length}) и оставить сообщения без изменений?`)) return;

    const batch = db.batch();
    currentReportsList.forEach(r => {
      batch.delete(db.collection('reports').doc(r.reportId));
    });
    batch.commit().then(() => {
      showToast('Все жалобы одобрены (сообщения оставлены)');
      fetchReports();
    }).catch(err => {
      console.error(err);
      showToast('Ошибка при массовом одобрении', 'error');
    });
  };

  window.deleteAllReportedMessages = function() {
    if (!isAdmin()) return;
    if (currentReportsList.length === 0) return;
    if (!confirm(`Удалить все репортнутые сообщения (${currentReportsList.length}) и закрыть жалобы?`)) return;

    const batch = db.batch();
    currentReportsList.forEach(r => {
      batch.delete(db.collection('messages').doc(r.messageId));
      batch.delete(db.collection('reports').doc(r.reportId));
    });
    batch.commit().then(() => {
      showToast('Все репортнутые сообщения удалены');
      fetchReports();
    }).catch(err => {
      console.error(err);
      showToast('Ошибка при массовом удалении', 'error');
    });
  };

  window.deleteReportedMessage = function(reportId, messageId) {
    if (!isAdmin()) return;
    db.collection('messages').doc(messageId).delete().then(() => {
      return db.collection('reports').doc(reportId).delete();
    }).then(() => {
      showToast('Сообщение удалено, жалоба закрыта');
      fetchReports();
    }).catch(err => {
      showToast('Ошибка удаления', 'error');
    });
  };

  // Необоснованная жалоба: закрыть и выдать жалобщику мут на 1 день
  window.dismissReportWithMute = function(reportId, reporterUid) {
    if (!isAdmin()) return;
    if (!reporterUid) return;
    if (!confirm('Жалоба необоснованная? Закрыть её и выдать жалобщику мут на 1 день (гостевая, комментарии, жалобы)?')) return;
    primaryDb.collection('users').doc(reporterUid).update(buildReportMuteFields('Необоснованная жалоба'))
      .then(() => db.collection('reports').doc(reportId).delete())
      .then(() => {
        showToast('Жалоба закрыта, жалобщик получил мут на 1 день');
        fetchReports();
      })
      .catch(err => {
        console.error(err);
        showToast('Ошибка выдачи мута', 'error');
      });
  };

  window.dismissReport = function(reportId) {
    if (!isAdmin()) return;
    db.collection('reports').doc(reportId).delete().then(() => {
      showToast('Жалоба закрыта');
      fetchReports();
    }).catch(err => {
      showToast('Ошибка', 'error');
    });
  };

  window.togglePinMessage = function(id, currentPinned) {
    if (!isAdmin()) {
      showToast('Недостаточно прав!', 'error');
      return;
    }
    db.collection('messages').doc(id).update({
      pinned: !currentPinned,
      pinnedUntil: null
    }).then(() => {
      showToast(!currentPinned ? 'Сообщение закреплено' : 'Сообщение откреплено');
    }).catch(err => {
      showToast('Ошибка при изменении закрепления', 'error');
    });
  };

  // Лимит закреплений по тарифу. Подсчёт в интерфейсе; для строгого лимита
  // против одновременных запросов потребуется callable Cloud Function.
  function canSelfPin() {
    const tier = getNexoraSubscriptionTier(currentUserProfile || {});
    if (tier === 'free') return false;
    const maxPins = tier === 'premium' ? 3 : 1;
    const activePins = currentMessagesList.filter(m => m.userId === (auth.currentUser && auth.currentUser.uid) && m.pinned && (!m.pinnedUntil || m.pinnedUntil > Date.now())).length;
    return activePins < maxPins;
  }

  window.selfPinMessage = function(id) {
    const user = auth.currentUser;
    const msg = currentMessagesList.find(m => m.id === id);
    if (!user || !msg || msg.userId !== user.uid || !canSelfPin()) {
      showToast('Лимит закреплений вашего тарифа достигнут или функция недоступна', 'error');
      return;
    }
    db.collection('messages').doc(id).update({ pinned: true, pinnedUntil: null }).then(() => {
      const cached = currentMessagesList.find(m => m.id === id);
      if (cached) { cached.pinned = true; cached.pinnedUntil = null; }
      showToast('Публикация закреплена в профиле');
      sortAndRender();
    }).catch(err => {
      console.error(err);
      showToast('Не удалось закрепить публикацию. Проверьте Firestore Rules.', 'error');
    });
  };

  window.deleteVideo = function(id) {
    if (!isAdmin()) {
      showToast('Недостаточно прав!', 'error');
      return;
    }
    if (confirm('Удалить это видео из ленты?')) {
      db.collection('videos').doc(id).delete().then(() => {
        showToast('Видео успешно удалено');
      }).catch(err => {
        showToast('Ошибка удаления видео', 'error');
      });
    }
  };

  // Зарегистрировать нового пользователя (email/пароль)
  // Время открытия формы регистрации — простая антибот-проверка "слишком быстрое заполнение" (см. ниже)
  let regFormOpenedAt = 0;

  function registerUser() {
    const username = document.getElementById('regUsername').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value.trim();

    // Антибот-проверка №1: honeypot-поле — невидимо человеку, но простые боты-автозаполнялки его находят и заполняют
    const honeypotEl = document.getElementById('regHoneypot');
    if (honeypotEl && honeypotEl.value.trim() !== '') {
      console.warn('Antibot: honeypot triggered on register');
      showToast('Ошибка регистрации. Попробуйте ещё раз.', 'error');
      return;
    }
    // Антибот-проверка №2: форма заполнена и отправлена мгновенно (< 1.2с) — типично для скриптовых ботов
    if (regFormOpenedAt && Date.now() - regFormOpenedAt < 1200) {
      showToast('Слишком быстро! Попробуйте ещё раз через пару секунд.', 'error');
      return;
    }

    if (!username || !email || !password) {
      showToast('Заполните все поля!', 'error');
      return;
    }
    if (!isSafeUsername(username)) {
      showToast('Ник: 2-30 символов, только буквы/цифры/пробел/_/-/.  (без кавычек и спецсимволов)', 'error');
      return;
    }
    if (password.length < 6) {
      showToast('Пароль должен быть не менее 6 символов!', 'error');
      return;
    }

    // Регистрация email всегда на primaryAuth
    primaryAuth.createUserWithEmailAndPassword(email, password)
      .then((userCredential) => {
        authEpoch++;
        auth = primaryAuth;
        db = primaryDb;
        localStorage.removeItem(TG_ACTIVE_KEY);
        recordLoginLog(userCredential.user.uid);
        return userCredential.user.updateProfile({
          displayName: username
        }).then(() => {
          return primaryDb.collection('users').doc(userCredential.user.uid).set({
            username: username,
            avatarUrl: '',
            bio: '',
            tags: '',
            friends: [],
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
          });
        }).then(() => userCredential.user);
      })
      .then((user) => {
        handleAuthUser(user);
        renderTgAccountSwitcher();
        closeRegisterModal();
        showToast('Аккаунт успешно создан!');
        updateGlobalStatistics();
      })
      .catch((error) => {
        console.error(error);
        if (error.code === 'auth/email-already-in-use') {
          showToast('Этот email уже занят!', 'error');
        } else {
          showToast('Ошибка: ' + error.message, 'error');
        }
      });
  }

  // Войти в аккаунт (email/пароль)
  function loginUser() {
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value.trim();

    if (!email || !password) {
      showToast('Заполните все поля!', 'error');
      return;
    }

    // Email/пароль всегда на основном Firebase-приложении (primaryAuth),
    // а не на tg_* инстансе — иначе "неверный пароль" при активном Telegram-аккаунте.
    primaryAuth.signInWithEmailAndPassword(email, password)
      .then((userCredential) => {
        // Переключаемся на email-сессию
        authEpoch++;
        auth = primaryAuth;
        db = primaryDb;
        localStorage.removeItem(TG_ACTIVE_KEY);
        recordLoginLog(userCredential.user.uid);
        handleAuthUser(userCredential.user);
        renderTgAccountSwitcher();
        closeLoginModal();
        showToast('Успешный вход в аккаунт!');
      })
      .catch((error) => {
        console.error(error);
        if (error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
          showToast('Неверный email или пароль!', 'error');
        } else if (error.code === 'auth/too-many-requests') {
          showToast('Слишком много попыток. Попробуйте позже.', 'error');
        } else {
          showToast('Ошибка входа: ' + (error.message || error.code), 'error');
        }
      });
  }

  // Войти через Twitch (кастомный OIDC-провайдер Firebase).
  // ВАЖНО: чтобы это заработало, провайдер нужно один раз настроить в Firebase Console:
  // Authentication → Sign-in method → Add new provider → OpenID Connect,
  // указать Client ID/Secret из приложения на dev.twitch.tv/console/apps
  // и присвоить провайдеру ID именно "oidc.twitch" (или поменять строку ниже на свой ID).
  window.loginWithTwitch = function() {
    if (typeof firebase.auth.OAuthProvider !== 'function') {
      showToast('Вход через Twitch недоступен', 'error');
      return;
    }
    const provider = new firebase.auth.OAuthProvider('oidc.twitch');
    primaryAuth.signInWithPopup(provider)
      .then((result) => {
        authEpoch++;
        auth = primaryAuth;
        db = primaryDb;
        localStorage.removeItem(TG_ACTIVE_KEY);
        recordLoginLog(result.user.uid);
        // Запоминаем Twitch в профиле, чтобы иконка вела на канал
        const tw = (result.additionalUserInfo && result.additionalUserInfo.profile) || {};
        const twLogin = String(tw.preferred_username || result.user.displayName || '').trim();
        const twId = String(tw.sub || '');
        const uref = primaryDb.collection('users').doc(result.user.uid);
        uref.get().then(d => {
          const extra = { twitchLogin: twLogin, twitchId: twId };
          if (!d.exists) {
            Object.assign(extra, {
              username: result.user.displayName || twLogin || 'User',
              avatarUrl: result.user.photoURL || tw.picture || '', bio: '', tags: '', friends: [],
              createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
          }
          return uref.set(extra, { merge: true });
        }).catch(e => console.error('Twitch profile save error:', e)).then(() => handleAuthUser(result.user));
        renderTgAccountSwitcher();
        closeLoginModal();
        closeRegisterModal();
        showToast('Успешный вход через Twitch!');
      })
      .catch((error) => {
        console.error(error);
        if (error.code === 'auth/operation-not-allowed') {
          showToast('Вход через Twitch ещё не настроен на сервере', 'error');
        } else if (error.code === 'auth/popup-closed-by-user') {
          // пользователь сам закрыл окно — тихо игнорируем
        } else {
          showToast('Ошибка входа через Twitch: ' + (error.message || error.code), 'error');
        }
      });
  };

  // Выйти из аккаунта
  function logoutUser() {
    const activeTelegramId = localStorage.getItem(TG_ACTIVE_KEY);
    if (activeTelegramId) {
      // Telegram-сессия не уничтожается — просто становится неактивной,
      // вернуться к ней потом можно из списка аккаунтов без повторного входа.
      switchToDefaultAccount();
      showToast('Вы вышли из аккаунта');
    } else {
      auth.signOut().then(() => {
        showToast('Вы вышли из аккаунта');
      });
    }
  }

  // Проверка ника на безопасные символы (защита от XSS-инъекции через inline onclick-обработчики,
  // куда ник подставляется во многих местах сайта). Разрешены буквы (лат./рус.), цифры, пробел,
  // _ - . — запрещены кавычки, угловые скобки, обратный слэш и т.п.
  function isSafeUsername(name) {
    return typeof name === 'string' &&
      name.length >= 2 && name.length <= 30 &&
      /^[a-zA-Zа-яА-ЯёЁ0-9 _.\-]+$/.test(name);
  }

  // Сохранить изменения профиля
  window.deleteOwnNexoraAccount = async function () {
  const user = auth && auth.currentUser;
  if (!user || !user.uid) { showToast('Сначала войдите в аккаунт', 'error'); return; }
  const typed = prompt('Удаление аккаунта необратимо. Все данные профиля будут удалены.\n\nДля подтверждения введи DELETE:');
  if (typed === null) return;
  if (typed.trim() !== 'DELETE') { showToast('Подтверждение не совпало. Аккаунт не удалён.', 'error'); return; }
  if (!confirm('Последнее подтверждение: действительно удалить аккаунт Nexora?')) return;
  let profileDocumentDeleted = false;
  try {
    // Удаляем документ профиля, затем Firebase Authentication.
    // Если Firebase отклонит удаление из-за устаревшей сессии, ниже восстановим документ.
    await db.collection('users').doc(user.uid).collection('private').doc('data').delete().catch(() => {});
    await db.collection('users').doc(user.uid).delete();
    profileDocumentDeleted = true;
    await user.delete();
    try {
      localStorage.removeItem('nexora_arcade_v2_' + new Date().toISOString().slice(0,10));
      localStorage.removeItem('nexora_profile_cache');
    } catch (_) {}
    closeEditProfileModal();
    showToast('Аккаунт удалён');
    setTimeout(() => location.reload(), 900);
  } catch (err) {
    console.error('Account deletion failed:', err);
    if (profileDocumentDeleted && auth.currentUser && auth.currentUser.uid === user.uid && currentUserProfile) {
      try { const { email, phone, birthday, ...publicProfile } = currentUserProfile;
        await db.collection('users').doc(user.uid).set(publicProfile); }
      catch (restoreError) { console.error('Could not restore profile after failed deletion:', restoreError); }
    }
    const message = err && err.code === 'auth/requires-recent-login'
      ? 'Для удаления войдите в аккаунт заново и повторите попытку.'
      : 'Не удалось удалить аккаунт: ' + (err.message || 'неизвестная ошибка');
    showToast(message, 'error');
  }
};

function saveProfileChanges() {
    const user = auth.currentUser;
    if (!user) return;

    const newAvatar = document.getElementById('editAvatarUrl').value.trim();
    const newUsername = document.getElementById('editUsernameInput').value.trim();
    const newBio = document.getElementById('editBioInput').value.trim();
    const newTags = document.getElementById('editTagsInput').value.trim();
    const newPhone = document.getElementById('editPhoneInput').value.trim();
    const newBirthday = document.getElementById('editBirthdayInput').value.trim();
    const nickColorCustomEl = document.getElementById('nickColorCustomInput');
    const newNickColor = nickColorCustomEl ? (nickColorCustomEl.value.trim() || nickColorCustomEl.dataset.picked || '') : '';
    const hasBadges = !!(currentUserProfile && (currentUserProfile.badges || []).length);
    const badgeFields = (hasBadges && window.pendingActiveBadge !== null && window.pendingActiveBadge !== undefined) ? { activeBadge: window.pendingActiveBadge } : {};
    const nxTier = getNexoraSubscriptionTier(currentUserProfile || {});
    const nxTheme = document.getElementById('nxProfileThemeInput')?.value || 'default';
    const nxCover = (document.getElementById('nxProfileCoverInput')?.value || '').trim();
    const nxNickEffect = document.getElementById('nxNickEffectInput')?.value || 'none';
    const safeThemes = ['default', 'violet', 'ocean', 'ember'];
    if (!safeThemes.includes(nxTheme) || (nxTier !== 'premium' && nxCover) || (nxTier !== 'premium' && nxNickEffect !== 'none')) {
      showToast('Недоступная настройка оформления для вашего тарифа', 'error');
      return;
    }
    if (nxCover && (!/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:\/[^\s\"'()<>]*)?$/i.test(nxCover) || nxCover.length > 500)) {
      showToast('Для обложки укажи корректную HTTPS-ссылку до 500 символов', 'error');
      return;
    }
    if (!nxIsSafeNickColor(newNickColor, nxTier === 'premium')) { showToast('Недопустимый цвет ника', 'error'); return; }
    if (!['none','neon','glow','shimmer','gradient'].includes(nxNickEffect)) { showToast('Недопустимый эффект ника', 'error'); return; }
    const nxProfileStyle = { theme: nxTheme, coverUrl: nxTier === 'premium' ? nxCover : '', nickEffect: nxTier === 'premium' ? nxNickEffect : 'none' };

    if (!isSafeUsername(newUsername)) {
      showToast('Ник: 2-30 символов, только буквы/цифры/пробел/_/-/.  (без кавычек и спецсимволов)', 'error');
      return;
    }

    if (!newUsername) {
      showToast('Никнейм не может быть пустым!', 'error');
      return;
    }

    user.updateProfile({
      displayName: newUsername
    }).then(() => {
      const saved = db.collection('users').doc(user.uid).set({
        username: newUsername,
        avatarUrl: newAvatar,
        bio: newBio,
        tags: newTags,
        nickColor: newNickColor,
        profileStyle: nxProfileStyle,
        ...badgeFields
      }, { merge: true });
      return saved.then(() => nxSavePrivateData(user.uid, { phone: newPhone, birthday: newBirthday, email: user.email || '' }));
    }).then(() => {
      return db.collection('messages').where('userId', '==', user.uid).get();
    }).then((snapshot) => {
      const batch = db.batch();
      snapshot.forEach(doc => {
        batch.update(doc.ref, {
          avatarUrl: newAvatar,
          author: newUsername
        });
      });
      return batch.commit();
    }).then(() => {
      closeEditProfileModal();
      showToast('Профиль и аватарки обновлены!');
      currentUserProfile.username = newUsername;
      currentUserProfile.avatarUrl = newAvatar;
      currentUserProfile.bio = newBio;
      currentUserProfile.tags = newTags;
      currentUserProfile.phone = newPhone;
      currentUserProfile.birthday = newBirthday;
      currentUserProfile.profileStyle = nxProfileStyle;
      if ('activeBadge' in badgeFields) currentUserProfile.activeBadge = badgeFields.activeBadge;
      updateDropdownUI(user, currentUserProfile);
      switchTab('main');
      showConfettiCelebration();
    }).catch(err => {
      console.error(err);
      showToast('Ошибка сохранения профиля', 'error');
    });
  }

  // Обновить содержимое выпадающего меню профиля в шапке сайта
  function updateDropdownUI(user, profile) {
    const dropdownUsernameText = document.getElementById('dropdownUsernameText');
    const authDropdownSection = document.getElementById('authDropdownSection');
    const dropdownAvatarBox = document.getElementById('dropdownAvatarBox');
    renderTgAccountSwitcher();

    // Подпись последней кнопки нижнего мобильного меню: "Войти" для гостя, "Профиль" для вошедшего
    const mbnProfileLabel = document.getElementById('mbnProfileLabel');
    if (mbnProfileLabel) mbnProfileLabel.textContent = user ? 'Профиль' : 'Войти';

    if (gbInput && gbSendBtn) {
      if (user && profile) {
        gbInput.disabled = false;
        gbInput.placeholder = 'Напишите текстовое сообщение...';
        gbSendBtn.disabled = false;
        const gbStickerBtn = document.getElementById('gbStickerBtn');
        if (gbStickerBtn) gbStickerBtn.disabled = false;
      } else {
        gbInput.disabled = true;
        gbInput.placeholder = 'Войдите в аккаунт, чтобы писать в гостевой книге';
        gbSendBtn.disabled = true;
        const gbStickerBtn = document.getElementById('gbStickerBtn');
        if (gbStickerBtn) gbStickerBtn.disabled = true;
      }
    }

    if (user) {
      const name = profile.username || user.displayName || 'Пользователь';
      const adminBadgeStr = isAdmin() ? ' [Админ]' : '';
      const mySub = profile.subTier && profile.subExpiresAt && profile.subExpiresAt > Date.now() ? profile.subTier : null;
      const mySubBadgeStr = mySub === 'premium' ? 'PREMIUM ' : (mySub === 'lite' ? 'LITE' : '');
      dropdownUsernameText.textContent = name + adminBadgeStr + mySubBadgeStr;
      const settingsAuthLabel = document.getElementById('settingsAuthLabel');
      if (settingsAuthLabel) settingsAuthLabel.textContent = name;

      if (profile.avatarUrl) {
        dropdownAvatarBox.innerHTML = `<img src="${escapeHtml(profile.avatarUrl)}" alt="Avatar" onerror="avatarImgFallback(this)">`;
      } else {
        dropdownAvatarBox.innerHTML = `<svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
      }

      let adminReportsItem = '';
      if (isAdmin()) {
        adminReportsItem = `
          <a href="#" class="dropdown-item" onclick="event.preventDefault(); openAdminPanelModal()">
            <svg viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
           Админ-панель
          </a>
        `;
      }

      authDropdownSection.innerHTML = `
        ${adminReportsItem}
        <a href="#" class="dropdown-item" onclick="event.preventDefault(); openMyProfileModal()">
          <svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          Профиль
        </a>
        <a href="#" class="dropdown-item logout" onclick="event.preventDefault(); logoutUser()">
          <svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          Выйти (${name})
        </a>
      `;
    } else {
      dropdownUsernameText.textContent = 'Гость';
      const settingsAuthLabelGuest = document.getElementById('settingsAuthLabel');
      if (settingsAuthLabelGuest) settingsAuthLabelGuest.textContent = 'Войти / Профиль';
      dropdownAvatarBox.innerHTML = `<svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
      authDropdownSection.innerHTML = `
        <a href="#" class="dropdown-item" onclick="event.preventDefault(); openLoginModal()">
          <svg viewBox="0 0 24 24"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
          Войти
        </a>
        <a href="#" class="dropdown-item" onclick="event.preventDefault(); openRegisterModal()">
          <svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
          Регистрация
        </a>
      `;
    }
  }

  // (Обработка входа теперь происходит через handleAuthUser() и primaryAuth.onAuthStateChanged
  // выше, в блоке "ВХОД ЧЕРЕЗ TELEGRAM + МУЛЬТИАККАУНТЫ" — так поддерживаются оба варианта:
  // и обычный email/пароль-аккаунт, и переключение между несколькими Telegram-аккаунтами.)

  // Отформатировать время сообщения для отображения
  function formatMessageTime(createdAt, localTime) {
    const date = createdAt ? createdAt.toDate() : (localTime ? new Date(localTime) : new Date());
    const now = new Date();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    const timeStr = `${hours}:${minutes}`;
    const dateStr = `${day}.${month}.${year}`;
    const tooltip = `${timeStr} ${dateStr}`;

    const isToday = date.toDateString() === now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = date.toDateString() === yesterday.toDateString();

    let display = '';
    if (isToday) display = `сегодня в ${timeStr}`;
    else if (isYesterday) display = `вчера в ${timeStr}`;
    else display = `${dateStr} в ${timeStr}`;

    return { display, tooltip };
  }

  // Обновить общую статистику платформы (счётчики и т.д.)
  function updateGlobalStatistics() {
    db.collection('users').get().then(snap => {
      if (statTotalUsersEl) statTotalUsersEl.textContent = snap.size || 1;
    }).catch(() => {});

    if (statCommentsCountEl) statCommentsCountEl.textContent = currentMessagesList.filter(nxIsPost).length;
    if (statVideosCountEl) statVideosCountEl.textContent = currentVideosList.filter(v => !v.status || v.status === 'approved').length;
    if (statGamesCountEl) statGamesCountEl.textContent = document.querySelectorAll('#gamesGrid .game-card').length;
    nxRenderHome();
  }

  // Посчитать суммарное количество реакций
  function getTotalReactions(reactions) {
    if (!reactions) return 0;
    return Object.values(reactions).reduce((a, b) => a + b, 0);
  }

  // Получить счётчики лайк/дизлайк поста (с обратной совместимостью со старым полем reactions)
  function getPostVoteCounts(msg) {
    let votesUp = Number(msg.votesUp || 0);
    let votesDown = Number(msg.votesDown || 0);
    if (!msg.votesUp && !msg.votesDown && msg.reactions) {
      votesUp = Number(msg.reactions['👍'] || msg.reactions['❤'] || 0);
      votesDown = Number(msg.reactions['👎'] || 0);
    }
    return { votesUp, votesDown };
  }

  // Суммарный "рейтинг" поста (лайки минус дизлайки)
  function getPostScore(msg) {
    const { votesUp, votesDown } = getPostVoteCounts(msg);
    return votesUp - votesDown;
  }

  // ===== Кэш подписчиков (Premium / Lite) для бейджей и цвета ника =====
  let premiumUsersMap = {};
  primaryDb.collection('users').where('subTier', 'in', ['lite', 'premium']).onSnapshot((snap) => {
    const map = {};
    snap.forEach(d => {
      const u = d.data();
      if (u.subExpiresAt && u.subExpiresAt > Date.now()) map[d.id] = u;
    });
    premiumUsersMap = map;
    if (typeof renderMessages === 'function') renderMessages();
  }, (err) => console.error('premium users snapshot error:', err));

  // Обновить бейдж подписки (корона Premium / галочка Lite) и рамку аватара на странице профиля
  function applyProfilePremiumBadge(userId) {
    const badgeEl = document.getElementById('modalUserSubBadge');
    const avatarBox = document.getElementById('modalUserAvatar');
    if (!badgeEl) return;
    const u = premiumUsersMap[userId];
    if (avatarBox) { avatarBox.classList.toggle('avatar-frame-premium', !!(u && u.subTier === 'premium')); avatarBox.classList.toggle('avatar-frame-lite', !!(u && u.subTier === 'lite')); }
    if (!u) { badgeEl.innerHTML = getProfileBadgeHTML(userId); return; }
    if (u.subTier === 'premium') {
      badgeEl.innerHTML = `<span class="np-profile-badge-premium"><svg class="np-crown-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M3 18h18l1.2-9-5.2 4-3-6-3 6-5.2-4L3 18z"/></svg>PREMIUM</span>`;
    } else {
      badgeEl.innerHTML = `<span class="np-profile-badge-lite"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>LITE</span>`;
    }
    badgeEl.innerHTML += getProfileBadgeHTML(userId);
  }

  // ===== Значки профиля (получаются за пасхалки, включаются в редакторе профиля) =====
  const PROFILE_BADGES = { dota2: { name: 'Dota 2', img: 'characters/badge-dota2.png' } };
  let badgeUsersMap = {};
  primaryDb.collection('users').where('activeBadge', 'in', Object.keys(PROFILE_BADGES)).onSnapshot((snap) => {
    const map = {};
    snap.forEach(d => { map[d.id] = d.data().activeBadge; });
    badgeUsersMap = map;
    if (typeof renderMessages === 'function') renderMessages();
  }, (err) => console.error('profile badges snapshot error:', err));

  // HTML значка профиля рядом с ником (пустая строка, если значок не включён)
  function getProfileBadgeHTML(userId) {
    const b = PROFILE_BADGES[badgeUsersMap[userId]];
    if (!b) return '';
    return `<img class="user-profile-badge" src="${b.img}" alt="${b.name}" title="${b.name}" width="18" height="18">`;
  }

  // Сформировать HTML-бейдж подписки пользователя (Premium/Lite) + значок профиля
  function getUserBadgeHTML(userId) {
    const u = premiumUsersMap[userId];
    let html = '';
    if (u) {
      html = u.subTier === 'premium'
        ? '<span class="user-sub-badge" title="Premium">PRO</span>'
        : '<span class="user-sub-badge" title="Lite">✓</span>';
    }
    return html + getProfileBadgeHTML(userId);
  }

  // Сформировать inline-стиль отображения никнейма по подписке пользователя
  function getUserNameStyle(userId) {
    const u = premiumUsersMap[userId];
    if (!u) return '';
    if (u.subTier === 'premium') {
      const effect = u.profileStyle && u.profileStyle.nickEffect;
      const effectClass = ({neon:'nx-nick-neon',glow:'nx-nick-glow',shimmer:'nx-nick-shimmer',gradient:'nx-nick-gradient'})[effect] || '';
      const useEffectGradient = effect === 'shimmer' || effect === 'gradient';
      const colorStyle = !useEffectGradient && u.nickColor && nxIsSafeNickColor(u.nickColor, true) ? `style="background:${escapeHtml(u.nickColor)};-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:800;"` : '';
      return `${colorStyle}class="name-premium ${effectClass}"`;
    }
    return u.nickColor && nxIsSafeNickColor(u.nickColor, false) ? `style="color:${escapeHtml(u.nickColor)};font-weight:700;"` : 'class="name-lite"';
  }

  var nxLimit = 100, nxUnsubMessages = null, nxSnapshotDocs = [], nxSnapshotFull = false;
  var nxExtraPosts = new Map(); // закреплённые, открытые по ссылке и посты профиля вне порции

  function nxRefreshMessages() {
    const seen = new Set(nxSnapshotDocs.map(m => m.id));
    currentMessagesList = nxSnapshotDocs
      .concat([...nxExtraPosts.values()].filter(m => !seen.has(m.id)))
      .filter(m => !m.hidden || isAdmin());
    updateGlobalStatistics();
    sortAndRender();
    renderPhotosGrid();
    renderFriendsList();
    initialMessagesLoaded = true;
    tryHideInitialLoader();
    tryOpenDeepLinkPost();
  }

  function nxSubscribeMessages() {
    if (nxUnsubMessages) nxUnsubMessages();
    nxUnsubMessages = db.collection('messages').orderBy('createdAt', 'desc').limit(nxLimit).onSnapshot((snapshot) => {
      nxSnapshotDocs = [];
      snapshot.forEach(doc => { nxSnapshotDocs.push({ id: doc.id, ...doc.data() }); });
      nxSnapshotFull = snapshot.size >= nxLimit;
      nxRefreshMessages();
    }, (err) => { console.error('messages:', err); initialMessagesLoaded = true; tryHideInitialLoader(); });
  }
  nxSubscribeMessages();
  nxLoadExtra(db.collection('messages').where('pinned', '==', true));
  primaryAuth.onAuthStateChanged(() => setTimeout(nxRefreshMessages, 500));

  // Правила Firestore не фильтруют запрос: полный список доступен только админу.
  // Остальным при отказе запрашиваем только одобренные видео.
  let nxVideosUnsub = null;
  function nxSubscribeVideos(onlyApproved) {
    if (nxVideosUnsub) nxVideosUnsub();
    const ref = db.collection('videos');
    const query = onlyApproved ? ref.where('status', '==', 'approved') : ref;
    nxVideosUnsub = query.onSnapshot((snapshot) => {
      currentVideosList = [];
      snapshot.forEach(doc => { currentVideosList.push({ id: doc.id, ...doc.data() }); });
      updateVideoCategoryCounts();
      renderVideosGrid();
      updateGlobalStatistics();
      initialVideosLoaded = true;
      tryHideInitialLoader();
    }, (err) => {
      if (!onlyApproved) return nxSubscribeVideos(true);
      console.error('videos:', err);
      initialVideosLoaded = true;
      tryHideInitialLoader();
    });
  }
  nxSubscribeVideos(false);
  primaryAuth.onAuthStateChanged(() => nxSubscribeVideos(false));

  // Найти пользователей платформы по поисковому запросу
  function searchPlatformUsers(query) {
    const container = document.getElementById('userSearchResults');
    const q = query.toLowerCase().trim();
    if (!q) {
      container.innerHTML = '<div style="color: var(--muted); text-align: center; padding: 20px; grid-column: 1/-1;">Введите запрос для поиска пользователей...</div>';
      return;
    }
    db.collection('users').get().then(snapshot => {
      container.innerHTML = '';
      let results = [];
      snapshot.forEach(doc => {
        const u = doc.data();
        const uname = (u.username || '').toLowerCase();
        const uemail = (u.email || '').toLowerCase();
        if (uname.includes(q)) {
          results.push({ id: doc.id, ...u });
        }
      });
      if (results.length === 0) {
        container.innerHTML = '<div style="color: var(--muted); text-align: center; padding: 20px; grid-column: 1/-1;">Пользователи не найдены</div>';
        return;
      }
      results.forEach(user => {
        const isMe = auth.currentUser && auth.currentUser.uid === user.id;
        const myFriends = currentUserProfile && currentUserProfile.friends ? currentUserProfile.friends : [];
        const isFriend = myFriends.includes(user.id);
        
        const card = document.createElement('div');
        card.style.cssText = 'background: rgba(150,150,150,0.05); border: 1px solid var(--card-border); border-radius: 10px; padding: 14px; display: flex; align-items: center; gap: 12px;';
        
        let avatarHtml = user.avatarUrl ? `<img src="${escapeHtml(user.avatarUrl)}" style="width:40px;height:40px;border-radius:50%;object-fit:cover;">` : `<div style="width:40px;height:40px;border-radius:50%;background:var(--accent);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;">${(user.username || 'U')[0].toUpperCase()}</div>`;
        
        card.innerHTML = `
          ${avatarHtml}
          <div style="flex:1; min-width:0;">
            <div style="font-weight:700; color:var(--text); font-size:14px; cursor:pointer;" onclick="openUserProfile('${user.id}', '${escapeHtml(user.username)}', '${escapeHtml(user.avatarUrl || '')}')">${escapeHtml(user.username || 'Пользователь')}</div>
            <div style="font-size:12px; color:var(--muted); overflow:hidden; text-overflow:ellipsis;">@${escapeHtml((user.username || '').toLowerCase().replace(/\s+/g, ''))}</div>
          </div>
          <div style="display:flex; gap:6px;">
            <button class="reaction-btn" onclick="openUserProfile('${user.id}', '${escapeHtml(user.username)}', '${escapeHtml(user.avatarUrl || '')}')">Профиль</button>
            ${!isMe ? `<button class="reaction-btn ${isFriend ? 'active' : ''}" onclick="toggleFriend('${user.id}')">${isFriend ? '✓ В друзьях' : '+ Друг'}</button>` : ''}
          </div>
        `;
        container.appendChild(card);
      });
    }).catch(err => {
      console.error(err);
      container.innerHTML = '<div style="color: var(--danger); text-align: center; padding: 20px; grid-column: 1/-1;">Ошибка поиска</div>';
    });
  }

  window.toggleFriend = function(targetUserId) {
    const user = auth.currentUser;
    if (!user) {
      showToast('Войдите в аккаунт, чтобы добавлять друзей!', 'error');
      return;
    }
    if (!currentUserProfile.friends) currentUserProfile.friends = [];
    const idx = currentUserProfile.friends.indexOf(targetUserId);
    if (idx > -1) {
      currentUserProfile.friends.splice(idx, 1);
      showToast('Пользователь удален из друзей');
    } else {
      currentUserProfile.friends.push(targetUserId);
      showToast('Пользователь добавлен в друзья!');
    }
    db.collection('users').doc(user.uid).update({
      friends: currentUserProfile.friends
    }).then(() => {
      const searchInp = document.getElementById('userSearchInput');
      if (searchInp && searchInp.value.trim()) {
        searchPlatformUsers(searchInp.value);
      }
      renderFriendsList();
    }).catch(err => {
      console.error(err);
      showToast('Ошибка обновления друзей', 'error');
    });
  };

  // Отрисовать список друзей
  function renderFriendsList() {
    const listContainer = document.getElementById('myFriendsList');
    const feedContainer = document.getElementById('friendsActivityFeed');
    if (!listContainer || !feedContainer) return;

    const user = auth.currentUser;
    if (!user) {
      listContainer.innerHTML = '<div style="color: var(--muted); text-align: center; padding: 20px;">Войдите в аккаунт, чтобы управлять друзьями</div>';
      feedContainer.innerHTML = '<div style="color: var(--muted); text-align: center; padding: 20px;">Войдите в аккаунт</div>';
      return;
    }

    const friendsIds = currentUserProfile && currentUserProfile.friends ? currentUserProfile.friends : [];
    if (friendsIds.length === 0) {
      listContainer.innerHTML = '<div style="color: var(--muted); text-align: center; padding: 20px;">У вас пока нет друзей в списке. Используйте поиск выше!</div>';
      feedContainer.innerHTML = '<div style="color: var(--muted); text-align: center; padding: 20px;">Нет активности друзей</div>';
      return;
    }

    listContainer.innerHTML = '';
    friendsIds.forEach(fId => {
      db.collection('users').doc(fId).get().then(doc => {
        if (!doc.exists) return;
        const fData = doc.data();
        const div = document.createElement('div');
        div.style.cssText = 'background: rgba(150,150,150,0.05); border: 1px solid var(--card-border); border-radius: 8px; padding: 10px 14px; display: flex; align-items: center; justify-content: space-between;';
        div.innerHTML = `
          <div style="display: flex; align-items: center; gap: 10px; cursor: pointer;" onclick="openUserProfile('${fId}', '${escapeHtml(fData.username)}', '${escapeHtml(fData.avatarUrl || '')}')">
            <div class="${premiumUsersMap[fId] && premiumUsersMap[fId].subTier === 'premium' ? 'avatar-frame-premium' : (premiumUsersMap[fId] && premiumUsersMap[fId].subTier === 'lite' ? 'avatar-frame-lite' : '')}" style="width:34px; height:34px; border-radius:50%; background:var(--accent); display:flex; align-items:center; justify-content:center; color:#fff; font-weight:700; overflow:hidden;">
              ${fData.avatarUrl ? `<img src="${escapeHtml(fData.avatarUrl)}" style="width:100%;height:100%;object-fit:cover;">` : (fData.username || 'U')[0].toUpperCase()}
            </div>
            <span style="font-weight:600; font-size:13.5px;" ${getUserNameStyle(fId)}>${escapeHtml(fData.username || 'Пользователь')}</span>${getUserBadgeHTML(fId)}
          </div>
          <button class="reaction-btn" style="color:var(--danger);" onclick="toggleFriend('${fId}')">Удалить</button>
        `;
        listContainer.appendChild(div);
      });
    });

    const friendMsgs = currentMessagesList.filter(m => friendsIds.includes(m.userId) || friendsIds.includes(m.author));
    feedContainer.innerHTML = '';
    if (friendMsgs.length === 0) {
      feedContainer.innerHTML = '<div style="color: var(--muted); text-align: center; padding: 20px;">Друзья еще ничего не опубликовали</div>';
      return;
    }
    friendMsgs.slice(0, 10).forEach(m => {
      const timeInfo = formatMessageTime(m.createdAt, m.localTime);
      const div = document.createElement('div');
      div.style.cssText = 'background: rgba(150,150,150,0.04); border: 1px solid var(--card-border); border-radius: 8px; padding: 10px 12px; display: flex; flex-direction: column; gap: 4px;';
      div.innerHTML = `
        <div style="display: flex; justify-content: space-between; font-size: 11px; color: var(--accent); font-weight: 600;">
          <span>@${escapeHtml(m.author)}</span>
          <span>${timeInfo.display}</span>
        </div>
        <div style="font-size: 13px; color: var(--text);">${richText(m.text)}</div>
      `;
      feedContainer.appendChild(div);
    });
  }

  // Обновить счётчики видео по категориям
  function updateVideoCategoryCounts() {
    const publicVideos = currentVideosList.filter(v => !v.status || v.status === 'approved');
    const total = publicVideos.length;
    const funny = publicVideos.filter(v => v.category === 'Смешные').length;
    const truecrime = publicVideos.filter(v => v.category === 'Трукрайм').length;
    const exposes = publicVideos.filter(v => v.category === 'Разоблачения').length;
    const trailers = publicVideos.filter(v => v.category === 'Трейлеры').length;
    const other = publicVideos.filter(v => v.category === 'Разное').length;

    document.getElementById('count-rec').textContent = total;
    document.getElementById('count-funny').textContent = funny;
    document.getElementById('count-truecrime').textContent = truecrime;
    document.getElementById('count-exposes').textContent = exposes;
    document.getElementById('count-trailers').textContent = trailers;
    document.getElementById('count-other').textContent = other;
    const paidCount = document.getElementById('count-paid');
    if (paidCount) paidCount.textContent = publicVideos.filter(v => v.category === 'Платно').length;
  }

  // Извлечь ID видео из ссылки на YouTube
  function extractYoutubeId(url) {
    if (!url) return null;
    const re = /(?:youtube\.com\/watch\?v=|youtube\.com\/shorts\/|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/;
    const m = url.match(re);
    return m && m[1] ? m[1] : null;
  }

  // Определить платформу видео (YouTube / RUTUBE / TikTok) и извлечь ID
  function detectVideoLink(url) {
    if (!url) return null;

    const ytId = extractYoutubeId(url);
    if (ytId) return { platform: 'youtube', id: ytId };

    const ruMatch = url.match(/rutube\.ru\/(?:video|play\/embed|shorts)\/([a-zA-Z0-9_-]+)/i);
    if (ruMatch && ruMatch[1]) return { platform: 'rutube', id: ruMatch[1] };

    if (/tiktok\.com/i.test(url)) {
      const ttMatch = url.match(/tiktok\.com\/@[\w.-]+\/video\/(\d+)/i) || url.match(/(?:vm|vt)\.tiktok\.com\/([A-Za-z0-9]+)/i);
      if (ttMatch && ttMatch[1]) return { platform: 'tiktok', id: ttMatch[1] };
    }

    return null;
  }

  // Человекочитаемое название платформы + бейдж для карточки видео
  const VIDEO_PLATFORM_LABELS = { youtube: 'YouTube', rutube: 'RUTUBE', tiktok: 'TikTok' };
  const VIDEO_PLATFORM_COLORS = {
    youtube: 'linear-gradient(135deg,#ff4d4d,#b30000)',
    rutube: 'linear-gradient(135deg,#2fa8e0,#1a5f96)',
    tiktok: 'linear-gradient(135deg,#25f4ee,#ff0050)'
  };

  window.filterVideos = function(category, btnEl) {
    currentVideoFilter = category;
    document.querySelectorAll('#videoFilterBar .video-filter-btn').forEach(b => b.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');
    renderVideosGrid();
  };

  window.handleVideoUrlInput = function(url) {
    const info = detectVideoLink(url);
    const box = document.getElementById('suggestPreviewBox');
    const text = document.getElementById('suggestPreviewText');

    if (!info) {
      suggestVideoId = null;
      suggestVideoPlatform = null;
      suggestVideoTitle = '';
      suggestVideoThumb = '';
      box.style.backgroundImage = 'none';
      if (text) text.textContent = 'Превью видео появится здесь';
      return;
    }

    suggestVideoId = info.id;
    suggestVideoPlatform = info.platform;
    suggestVideoTitle = '';
    suggestVideoThumb = '';

    if (info.platform === 'youtube') {
      suggestVideoThumb = `https://img.youtube.com/vi/${info.id}/hqdefault.jpg`;
      box.style.backgroundImage = `url('${suggestVideoThumb}')`;
      if (text) text.textContent = 'Видео найдено ✓';
      fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${info.id}&format=json`)
        .then(r => r.ok ? r.json() : null)
        .then(data => { suggestVideoTitle = (data && data.title) ? data.title : ''; })
        .catch(() => { suggestVideoTitle = ''; });
      return;
    }

    // RUTUBE / TikTok — превью и название подтягиваем через их oEmbed
    box.style.backgroundImage = 'none';
    if (text) text.textContent = `Видео найдено ✓ (${VIDEO_PLATFORM_LABELS[info.platform]}, загрузка превью...)`;

    const oembedUrl = info.platform === 'rutube'
      ? `https://rutube.ru/api/oembed/?url=${encodeURIComponent(url)}&format=json`
      : `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`;

    fetch(oembedUrl)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data && data.thumbnail_url) {
          suggestVideoThumb = data.thumbnail_url;
          box.style.backgroundImage = `url('${suggestVideoThumb}')`;
        }
        suggestVideoTitle = (data && data.title) ? data.title : '';
        if (text) text.textContent = `Видео найдено ✓ (${VIDEO_PLATFORM_LABELS[info.platform]})`;
      })
      .catch(() => {
        if (text) text.textContent = `Видео найдено ✓ (${VIDEO_PLATFORM_LABELS[info.platform]}, превью недоступно)`;
      });
  };

  window.selectSuggestCategory = function(btnEl, category) {
    document.querySelectorAll('#suggestCategoryGrid .category-tag').forEach(b => b.classList.remove('selected'));
    btnEl.classList.add('selected');
    selectedSuggestCategory = category;
    const paidOptions = document.getElementById('paidVideoOptions');
    const submitBtn = document.getElementById('submitVideoSuggestionBtn');
    if (paidOptions) paidOptions.style.display = category === 'Платно' ? 'block' : 'none';
    if (submitBtn) submitBtn.textContent = category === 'Платно' ? 'Создать заявку и перейти к оплате' : 'Отправить';
  };

  window.submitVideoSuggestion = function() {
    if (blockedByRestriction('media', 'Публикация фото/видео/аудио')) return;
    const urlInput = document.getElementById('suggestVideoUrl');
    const commentInput = document.getElementById('suggestVideoComment');
    const url = urlInput.value.trim();
    const comment = commentInput.value.trim();
    const info = detectVideoLink(url);

    if (!url || !info) {
      showToast('Вставьте корректную ссылку на видео с YouTube, RUTUBE или TikTok!', 'error');
      return;
    }

    const paid = selectedSuggestCategory === 'Платно';
    const priceInput = document.getElementById('suggestVideoPrice');
    const price = paid ? Number(priceInput && priceInput.value) : 0;
    if (paid && (!auth.currentUser || !Number.isInteger(price) || price < 1 || price > 100000)) {
      showToast(!auth.currentUser ? 'Для платной заявки войдите в аккаунт' : 'Укажите сумму от 1 до 100 000 ₽', 'error');
      return;
    }

    const videoId = info.id;
    const platform = info.platform;
    const alreadyExists = currentVideosList.some(v => v.url === url || (v.platform === platform && v.videoId === videoId));
    if (alreadyExists) {
      showToast('Такое видео уже есть на сайте или ожидает проверки!', 'error');
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) {
      showToast('Чтобы предложить видео, войдите в аккаунт', 'error');
      return;
    }
    const authorName = currentUserProfile ? currentUserProfile.username : (currentUser.displayName || 'User');
    const userAvatarUrl = currentUserProfile ? currentUserProfile.avatarUrl : '';
    const userIdVal = currentUser.uid;

    // Открываем вкладку синхронно по нажатию пользователя: браузер не заблокирует
    // переход к DonationAlerts после завершения асинхронной записи в Firestore.
    const paymentWindow = paid ? window.open('about:blank', '_blank') : null;
    showActionLoader(paid ? 'Создание платной заявки...' : 'Отправка видео...');

    const videoRef = db.collection('videos').doc();
    const paymentCode = paid ? 'NEX-' + videoRef.id.slice(-7).toUpperCase() : null;
    const videoData = {
      videoId, platform, thumbnailUrl: suggestVideoThumb || '', url,
      title: suggestVideoTitle || 'Видео без названия',
      category: paid ? 'Платно' : selectedSuggestCategory,
      comment, userId: userIdVal, author: authorName, avatarUrl: userAvatarUrl,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      localTime: Date.now(), likes: 0,
      status: paid ? 'pending_payment' : 'pending',
      isPaidPlacement: paid,
      placementPrice: paid ? price : 0,
      ...(paid ? { paymentCode, paymentVerified: false } : {})
    };

    videoRef.set(videoData).then(async () => {
      if (paid) {
        // Уведомление — вспомогательное; основная очередь находится в разделе «Видео».
        try {
          await primaryDb.collection('notifications').add({
            title: '💎 Новая заявка на платное видео',
            body: `${authorName} предложил видео за ${price} ₽. Код платежа: ${paymentCode}. Проверьте перевод в DonationAlerts в разделе «Видео».`,
            authorName: 'Nexora • Модерация',
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            readBy: [], adminOnly: true, type: 'paid_video_review', videoId: videoRef.id
          });
        } catch (notificationError) {
          console.warn('Не удалось отправить уведомление админу; заявка доступна в очереди видео:', notificationError);
        }
        hideActionLoader();
        closeSuggestVideoModal();
        showToast('Заявка создана. Переведите ровно ' + price + ' ₽ и укажите код ' + paymentCode);
        const payUrl = 'https://www.donationalerts.com/r/d1scoragen';
        if (paymentWindow && !paymentWindow.closed) paymentWindow.location.href = payUrl;
        else showToast('Откройте DonationAlerts: ' + payUrl, 'error');
        // Код дополнительно копируем: его нужно указать в сообщении к переводу.
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(paymentCode).then(() => showToast('Код заявки скопирован: ' + paymentCode)).catch(() => {});
        }
        switchTab('videos');
        filterVideos('Платно', document.querySelector('#videoFilterBar .paid-video-filter'));
      } else {
        hideActionLoader();
        showToast('Видео отправлено на проверку. Оно появится после одобрения.');
        closeSuggestVideoModal();
        switchTab('videos');
      }
    }).catch(err => {
      if (paymentWindow && !paymentWindow.closed) paymentWindow.close();
      hideActionLoader();
      console.error(err);
      showToast('Ошибка создания заявки: ' + (err.message || 'попробуйте позже'), 'error');
    });
  };

  window.reviewPaidVideo = function(videoId, decision) {
    if (!isAdmin()) { showToast('Недостаточно прав!', 'error'); return; }
    const item = currentVideosList.find(v => v.id === videoId);
    if (!item || !['pending', 'pending_payment'].includes(item.status)) { showToast('Заявка уже обработана или не найдена', 'error'); return; }
    const approve = decision === 'approve';
    const free = item.status === 'pending';
    const promptText = free
      ? (approve ? 'Опубликовать это видео?' : 'Отклонить это видео?')
      : approve
      ? `Вы вручную проверили в DonationAlerts поступление ${item.placementPrice || 0} ₽ по коду ${item.paymentCode || 'без кода'}? После подтверждения видео станет публичным.`
      : 'Отклонить заявку? Видео не будет опубликовано.';
    if (!confirm(promptText)) return;
    showActionLoader(approve ? 'Публикация платного видео...' : 'Отклонение заявки...');
    db.collection('videos').doc(videoId).update({
      status: approve ? 'approved' : 'rejected',
      ...(free ? {} : { paymentVerified: approve, paymentStatus: approve ? 'verified' : 'rejected' }),
      reviewedAt: firebase.firestore.FieldValue.serverTimestamp(),
      reviewedBy: auth.currentUser.email || auth.currentUser.uid
    }).then(() => {
      hideActionLoader();
      sendPersonalNotification(item.userId, 'video', approve ? 'Видео опубликовано' : 'Видео отклонено', `«${String(item.title || 'Без названия').slice(0, 80)}»`);
      showToast(!approve ? 'Заявка отклонена; видео не опубликовано' : free ? 'Видео опубликовано' : 'Оплата подтверждена, видео опубликовано 💎');
      renderVideosGrid();
    }).catch(err => {
      hideActionLoader(); console.error(err);
      showToast('Не удалось обработать заявку: ' + err.message, 'error');
    });
  };

  window.playVideoCard = function(containerEl, videoDocId) {
    // Переносим пользователя на исходную платформу (YouTube/RUTUBE/TikTok) в новой вкладке
    const v = currentVideosList.find(item => item.id === videoDocId);
    if (v && v.url) {
      window.open(v.url, '_blank', 'noopener');
    } else if (v && v.platform === 'youtube' && v.videoId) {
      window.open(`https://www.youtube.com/watch?v=${v.videoId}`, '_blank', 'noopener');
    }
  };

  window.likeVideo = function(id) {
    const voteKey = `voted_video_${id}`;
    const hasVoted = localStorage.getItem(voteKey) === 'true';
    const videoRef = db.collection('videos').doc(id);

    db.runTransaction(async (transaction) => {
      const doc = await transaction.get(videoRef);
      if (!doc.exists) return;
      let likes = doc.data().likes || 0;
      if (hasVoted) {
        likes = Math.max(0, likes - 1);
        transaction.update(videoRef, { likes });
        localStorage.removeItem(voteKey);
      } else {
        likes = likes + 1;
        transaction.update(videoRef, { likes });
        localStorage.setItem(voteKey, 'true');
      }
    }).catch(err => {
      console.error(err);
      showToast('Ошибка реакции', 'error');
    });
  };

  // Отрисовать сетку видео
  function renderVideosGrid() {
    const grid = document.getElementById('videosGrid');
    if (!grid) return;
    grid.innerHTML = '';

    const isUserAdmin = isAdmin();
    const pendingPaid = isUserAdmin ? currentVideosList.filter(v => v.status === 'pending' || v.status === 'pending_payment') : [];
    let list = currentVideosList.filter(v => !v.status || v.status === 'approved');
    if (currentVideoFilter !== 'Рекомендуем') list = list.filter(v => v.category === currentVideoFilter);
    list.sort((a, b) => {
      const timeA = a.createdAt?.toMillis() || a.localTime || 0;
      const timeB = b.createdAt?.toMillis() || b.localTime || 0;
      if (currentVideoFilter === 'Рекомендуем') {
        if ((a.category === 'Платно') !== (b.category === 'Платно')) return a.category === 'Платно' ? -1 : 1;
        return (b.likes || 0) - (a.likes || 0) || timeB - timeA;
      }
      return timeB - timeA;
    });

    if (isUserAdmin && pendingPaid.length) {
      const queue = document.createElement('section');
      queue.className = 'paid-review-queue';
      queue.innerHTML = `<div class="paid-review-heading">Видео на проверке <span>${pendingPaid.length}</span></div>`;
      pendingPaid.forEach(v => {
        const row = document.createElement('div');
        row.className = 'paid-review-row';
        row.innerHTML = `<div class="paid-review-info"><b>${escapeHtml(v.title || 'Видео без названия')}</b><span>@${escapeHtml(v.author || 'Гость')} ${v.status === 'pending' ? '· бесплатное' : `· ${Number(v.placementPrice || 0)} ₽ · код <strong>${escapeHtml(v.paymentCode || '—')}</strong>`}</span><a href="${escapeHtml(v.url || '#')}" target="_blank" rel="noopener">Открыть исходное видео ↗</a><small>Сверьте в DonationAlerts точную сумму и код в сообщении к переводу. Публикуйте только после ручной проверки оплаты.</small></div><div class="paid-review-actions"><button type="button" class="paid-approve-btn" onclick="reviewPaidVideo('${v.id}','approve')">Оплата получена · опубликовать</button><button type="button" class="paid-reject-btn" onclick="reviewPaidVideo('${v.id}','reject')">Отклонить</button></div>`;
        queue.appendChild(row);
      });
      grid.appendChild(queue);
    }

    if (list.length === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = 'grid-column:1/-1;text-align:center;padding:40px;color:var(--muted);font-size:14px;';
      empty.textContent = 'В этой категории пока нет опубликованных видео. Предложите первое!';
      grid.appendChild(empty);
      return;
    }

    list.forEach(v => {
      const timeInfo = formatMessageTime(v.createdAt, v.localTime);
      const card = document.createElement('div');
      card.className = 'video-card';

      let adminBtn = '';
      if (isUserAdmin) {
        adminBtn = `<button onclick="event.stopPropagation(); deleteVideo('${v.id}')" title="Удалить видео" style="position:absolute; top:10px; right:10px; background: rgba(239,68,68,0.9); border:none; color:#fff; display:flex; align-items:center; justify-content:center; width:26px; height:26px; padding:0; border-radius:6px; z-index:20; cursor:pointer;"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"></path></svg></button>`;
      }

      const platform = v.platform || 'youtube';
      const thumbUrl = v.thumbnailUrl || (platform === 'youtube' ? `https://img.youtube.com/vi/${v.videoId}/hqdefault.jpg` : '');
      const thumbStyle = thumbUrl
        ? `background-image: url('${thumbUrl}');`
        : `background: ${VIDEO_PLATFORM_COLORS[platform] || VIDEO_PLATFORM_COLORS.youtube};`;

      card.innerHTML = `
        <div class="video-thumb-container" style="${thumbStyle}" onclick="playVideoCard(this, '${v.id}')">
          ${adminBtn}
          <span class="video-badge ${v.category === 'Платно' ? 'video-badge-paid' : ''}">${v.category === 'Платно' ? '💎 ' : '▶ '}${escapeHtml(v.category || '')}</span>
          ${platform !== 'youtube' ? `<span class="video-badge" style="left:auto; right:10px;">${VIDEO_PLATFORM_LABELS[platform] || platform}</span>` : ''}
        </div>
        <div class="video-info-box">
          <div class="video-title">${escapeHtml(v.title || 'Видео без названия')}</div>
          <div class="video-meta-row">
            <span class="video-author">@${escapeHtml(v.author || 'Гость')}</span>
            <span class="video-likes-count" style="cursor:pointer;" onclick="likeVideo('${v.id}')">👍 ${v.likes || 0}</span>
          </div>
          <div class="video-footer-meta">
            <span>${timeInfo.display}</span>
          </div>
        </div>
      `;
      grid.appendChild(card);
    });
  }

  if (sortSelect) sortSelect.addEventListener('change', sortAndRender);

  // Проверить, закреплено ли сообщение (и не истёк ли срок закрепления)
  function isMsgPinned(m) {
    return !!m.pinned && (!m.pinnedUntil || m.pinnedUntil > Date.now());
  }

  // Отсортировать и отрисовать список сообщений ленты/гостевой
  function sortAndRender() {
    const sortVal = sortSelect ? sortSelect.value : 'newest';
    const filteredList = currentMessagesList.filter(m => !isBlockedName(m.author) && !m.image);
    const sortedList = [...filteredList];

    sortedList.sort((a, b) => {
      const aPin = isMsgPinned(a), bPin = isMsgPinned(b);
      if (aPin && !bPin) return -1;
      if (!aPin && bPin) return 1;

      const timeA = a.createdAt?.toMillis() || a.localTime || 0;
      const timeB = b.createdAt?.toMillis() || b.localTime || 0;
      const popA = getTotalReactions(a.reactions);
      const popB = getTotalReactions(b.reactions);

      if (sortVal === 'newest') return timeB - timeA;
      if (sortVal === 'oldest') return timeA - timeB;
      if (sortVal === 'popular') {
        if (popB !== popA) return popB - popA;
        return timeB - timeA;
      }
      return timeB - timeA;
    });

    renderGuestbook(sortedList);
  }

  // Отрисовать гостевую книгу
  const GB_INITIAL_LIMIT = 3;
  let gbShowAllMessages = false;
  let gbLastFullList = [];
  let gbRevealPending = false;

  // Раскрыть гостевую книгу — показать все сообщения (остальные "вываливаются" вниз)
  function expandGuestbookMessages() {
    gbShowAllMessages = true;
    gbRevealPending = true;
    renderGuestbook(gbLastFullList);
  }

  // Отрисовать список сообщений гостевой книги
  function renderGuestbook(messagesToRender) {
    gbLastFullList = messagesToRender;
    gbMessagesContainer.innerHTML = '';
    const isUserAdmin = isAdmin();

    const hasMore = messagesToRender.length > GB_INITIAL_LIMIT;
    const displayList = gbShowAllMessages ? messagesToRender : messagesToRender.slice(0, GB_INITIAL_LIMIT);

    displayList.forEach((msg, index) => {
      const msgDiv = document.createElement('div');
      const isPinned = isMsgPinned(msg);
      let msgClass = isPinned ? 'gb-msg pinned-msg' : 'gb-msg';
      // Сообщения, появившиеся по кнопке "Показать ещё", плавно "вываливаются" вниз
      if (gbRevealPending && index >= GB_INITIAL_LIMIT) msgClass += ' gb-msg-reveal';
      msgDiv.className = msgClass;

      let reactionsHTML = '';
      if (msg.reactions) {
        for (const [emoji, count] of Object.entries(msg.reactions)) {
          const voteKey = `voted_${msg.id}_${emoji}`;
          const isMyVote = localStorage.getItem(voteKey) === 'true';
          const activeClass = isMyVote ? 'reaction-btn active' : 'reaction-btn';
          reactionsHTML += `<button class="${activeClass}" onclick="handleReaction('${msg.id}', '${emoji}')">${emoji} <span>${count}</span></button>`;
        }
      }

      const timeInfo = formatMessageTime(msg.createdAt, msg.localTime);

      // Закрепить / пожаловаться / удалить теперь лежат в меню «⋮» (компактнее, не мешают реакциям)
      const isOwnMsg = !!(auth.currentUser && msg.userId === auth.currentUser.uid);
      const canSelfPinNow = !isPinned && isOwnMsg && canSelfPin();
      const hasMenu = isUserAdmin || !isOwnMsg || canSelfPinNow;
      if (hasMenu) msgDiv.classList.add('has-menu');
      const menuBtnHTML = hasMenu
        ? `<button type="button" class="gb-menu-btn" onclick="openGbMessageMenu(event, '${msg.id}')" title="Ещё" aria-label="Ещё"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="12" cy="5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="19" r="1.9"/></svg></button>`
        : '';

      const pinnedBadgeHTML = isPinned ? `<span style="background: rgba(59, 130, 246, 0.2); color: var(--accent); font-size: 10px; padding: 2px 6px; border-radius: 4px; font-weight: 700; margin-left: 6px;">Закреплено</span>` : '';

      let avatarHTML = '';
      if (msg.avatarUrl) {
        avatarHTML = `<img src="${escapeHtml(msg.avatarUrl)}" alt="Avatar">`;
      } else {
        avatarHTML = (msg.author || 'A')[0].toUpperCase();
      }

      const safeAuthor = escapeHtml(msg.author || 'Пользователь');
      const safeUserId = escapeHtml(msg.userId || '');
      const safeAvatarUrl = escapeHtml(msg.avatarUrl || '');

      msgDiv.innerHTML = `
        <div class="gb-avatar ${premiumUsersMap[msg.userId] && premiumUsersMap[msg.userId].subTier === 'premium' ? 'avatar-frame-premium' : (premiumUsersMap[msg.userId] && premiumUsersMap[msg.userId].subTier === 'lite' ? 'avatar-frame-lite' : '')}" onclick="openUserProfile('${safeUserId}', '${safeAuthor}', '${safeAvatarUrl}')" title="Посмотреть профиль">${avatarHTML}</div>
        <div class="gb-content">
          ${menuBtnHTML}
          <div class="gb-user-row">
            <span class="gb-author" ${getUserNameStyle(msg.userId)} onclick="openUserProfile('${safeUserId}', '${safeAuthor}', '${safeAvatarUrl}')" title="Посмотреть профиль">${safeAuthor}</span>${getUserBadgeHTML(msg.userId)}
            <span class="gb-time" title="${timeInfo.tooltip}">${timeInfo.display}</span>
            ${pinnedBadgeHTML}
          </div>
          <div class="gb-text">${richText(msg.text)}</div>
          <div class="gb-reactions">
            ${reactionsHTML}
            <div class="emoji-picker-container">
              <button class="reaction-btn" onclick="togglePicker('${msg.id}')" title="Реакции"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="M8 14s1.5 2 4 2 4-2 4-2"></path><line x1="9" y1="9" x2="9.01" y2="9"></line><line x1="15" y1="9" x2="15.01" y2="9"></line></svg></button>
              <div class="emoji-picker-popup" id="picker-${msg.id}">
                <button class="picker-emoji-opt" onclick="handleReaction('${msg.id}', '👍')">👍</button>
                <button class="picker-emoji-opt" onclick="handleReaction('${msg.id}', '❤')">❤</button>
                <button class="picker-emoji-opt" onclick="handleReaction('${msg.id}', '🔥')">🔥</button>
                <button class="picker-emoji-opt" onclick="handleReaction('${msg.id}', '💀')">💀</button>
                <button class="picker-emoji-opt" onclick="handleReaction('${msg.id}', '🚀')">🚀</button>
                <button class="picker-emoji-opt" onclick="handleReaction('${msg.id}', '⭐')">⭐</button>
                <button class="picker-emoji-opt" onclick="handleReaction('${msg.id}', '💯')">💯</button>
              </div>
            </div>
            
          </div>
        </div>
      `;
      gbMessagesContainer.appendChild(msgDiv);
    });

    const showMoreWrap = document.getElementById('gbShowMoreWrap');
    const showMoreCount = document.getElementById('gbShowMoreCount');
    if (showMoreWrap) {
      if (hasMore && !gbShowAllMessages) {
        showMoreWrap.style.display = 'flex';
        if (showMoreCount) showMoreCount.textContent = `(${messagesToRender.length - GB_INITIAL_LIMIT})`;
      } else {
        showMoreWrap.style.display = 'none';
      }
    }
    gbRevealPending = false;
  }

  // Отрисовать сетку фотографий
  // ===================== 18+ ЦЕНЗУРА: состояние и хелперы =====================
  window.revealedNsfwIds = window.revealedNsfwIds || new Set();
  window.reelAlbumIndexes = window.reelAlbumIndexes || {};
  // Идентификаторы постов, для которых подсказка "Это альбом, можно листать"
  // уже была показана в текущем сеансе просмотра (сбрасывается при закрытии модалки).
  window.albumHintShownIds = window.albumHintShownIds || new Set();
  let albumHintShowTimer = null;
  let albumHintHideTimer = null;

  // Сбросить оба таймера показа/скрытия подсказки об альбоме
  function clearAlbumHintTimers() {
    if (albumHintShowTimer) { clearTimeout(albumHintShowTimer); albumHintShowTimer = null; }
    if (albumHintHideTimer) { clearTimeout(albumHintHideTimer); albumHintHideTimer = null; }
  }

  // Спрятать подсказку об альбоме сразу же, если пользователь сам стал листать —
  // ему это уже не нужно объяснять.
  function dismissAlbumHint(msgId) {
    clearAlbumHintTimers();
    const hintEl = document.getElementById(`albumHint_${msgId}`);
    if (hintEl) hintEl.classList.remove('show');
  }

  // Запланировать одноразовый показ подсказки об альбоме: если пользователь через
  // 1.8с всё ещё смотрит на первое фото — показать подсказку на ~3.2с и убрать.
  function scheduleAlbumHint(msgId) {
    if (window.albumHintShownIds.has(msgId)) return;
    albumHintShowTimer = setTimeout(() => {
      if ((window.reelAlbumIndexes[msgId] || 0) !== 0) return;
      const hintEl = document.getElementById(`albumHint_${msgId}`);
      if (!hintEl) return;
      hintEl.classList.add('show');
      window.albumHintShownIds.add(msgId);
      albumHintHideTimer = setTimeout(() => {
        hintEl.classList.remove('show');
      }, 3200);
    }, 1800);
  }

  // Получить массив изображений поста (альбом или одиночное фото)
  function getPostImages(msg) {
    if (Array.isArray(msg.images) && msg.images.length > 0) return msg.images;
    return msg.image ? [msg.image] : [];
  }

  // Снять цензуру 18+ с конкретного поста по клику пользователя
  function revealNsfwPost(msgId, event) {
    if (event) event.stopPropagation();
    window.revealedNsfwIds.add(msgId);
    const overlay = document.querySelectorAll(`[data-nsfw-overlay="${msgId}"]`);
    overlay.forEach(el => el.remove());
    document.querySelectorAll(`[data-nsfw-media="${msgId}"]`).forEach(el => el.classList.remove('nsfw-blurred'));
  }

  // Сгенерировать HTML цензурной плашки 18+ (compact — для ленты, иначе — для поста)
  function nsfwOverlayHTML(msgId, compact) {
    if (compact) {
      // В ленте контент нельзя раскрыть прямо с плашки — клик только открывает пост,
      // а снять цензуру можно уже внутри поста кнопкой "Нажмите, чтобы открыть материалы".
      return `
        <div class="nsfw-censor-badge" data-nsfw-overlay="${msgId}" title="Не для стрима — откройте пост, чтобы посмотреть">
          <div class="nsfw-censor-badge-icon">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
          </div>
        </div>`;
    }
    return `
      <div class="nsfw-censor-overlay" data-nsfw-overlay="${msgId}" onclick="revealNsfwPost('${msgId}', event)">
        <div class="nsfw-censor-box">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
          <div class="nsfw-censor-title">Не для стрима</div>
          <div class="nsfw-censor-hint">Нажмите, чтобы открыть материалы</div>
        </div>
      </div>`;
  }

  // Переключить фото/видео в альбоме внутри развёрнутого просмотра поста
  function changeAlbumSlide(msgId, dir, event) {
    if (event) event.stopPropagation();
    const msg = reelsAllPosts.find(m => m.id === msgId) || currentMessagesList.find(m => m.id === msgId);
    if (!msg) return;
    const imgs = getPostImages(msg);
    if (imgs.length <= 1) return;
    let idx = window.reelAlbumIndexes[msgId] || 0;
    idx = (idx + dir + imgs.length) % imgs.length;
    window.reelAlbumIndexes[msgId] = idx;
    renderAlbumFrame(msgId, imgs, idx);
    dismissAlbumHint(msgId);
  }

  // Переключиться на конкретный слайд альбома по клику на точку-индикатор
  function goToAlbumSlide(msgId, idx, event) {
    if (event) event.stopPropagation();
    window.reelAlbumIndexes[msgId] = idx;
    const msg = reelsAllPosts.find(m => m.id === msgId) || currentMessagesList.find(m => m.id === msgId);
    if (!msg) return;
    renderAlbumFrame(msgId, getPostImages(msg), idx);
    dismissAlbumHint(msgId);
  }

  // Отрисовать текущий слайд альбома внутри поста (фото или видео)
  function renderAlbumFrame(msgId, imgs, idx) {
    const frame = document.getElementById(`albumFrame_${msgId}`);
    if (!frame) return;
    const src = imgs[idx];
    const isVideo = src.startsWith('data:video/') || src.includes('.mp4') || src.includes('.webm');
    frame.innerHTML = isVideo
      ? `<video controls src="${escapeHtml(src)}"></video>`
      : `<img src="${escapeHtml(src)}" alt="Media" onclick="openAlbumLightbox('${msgId}', event)" />`;
    frame.parentElement.querySelectorAll('.album-dot').forEach((dot, i) => dot.classList.toggle('active', i === idx));
    // Если открыт полноэкранный лайтбокс этого же поста — держим его в синхроне со слайдом.
    if (window.lightboxState && window.lightboxState.msgId === msgId) {
      window.lightboxState.idx = idx;
      renderLightboxSlide();
    }
  }

  // ===================== ПОЛНОЭКРАННЫЙ ЛАЙТБОКС ФОТО/АЛЬБОМА =====================
  window.lightboxState = null;

  // Открыть полноэкранный просмотр картинки/альбома по клику на фото в посте
  window.openAlbumLightbox = function(msgId, event) {
    if (event) event.stopPropagation();
    const msg = reelsAllPosts.find(m => m.id === msgId) || currentMessagesList.find(m => m.id === msgId);
    if (!msg) return;
    const images = getPostImages(msg);
    if (!images.length) return;
    const startIdx = window.reelAlbumIndexes[msgId] || 0;
    window.lightboxState = { msgId, images, idx: startIdx };
    renderLightboxSlide();
    document.getElementById('albumLightbox').classList.add('show');
    document.body.style.overflow = 'hidden';
  };

  // Отрисовать текущий слайд в полноэкранном лайтбоксе
  function renderLightboxSlide() {
    const state = window.lightboxState;
    if (!state) return;
    const mediaEl = document.getElementById('albumLightboxMedia');
    const counterEl = document.getElementById('albumLightboxCounter');
    const prevBtn = document.getElementById('albumLightboxPrev');
    const nextBtn = document.getElementById('albumLightboxNext');
    const src = state.images[state.idx];
    const isVideo = src.startsWith('data:video/') || src.includes('.mp4') || src.includes('.webm');
    mediaEl.innerHTML = isVideo
      ? `<video controls autoplay src="${escapeHtml(src)}"></video>`
      : `<img src="${escapeHtml(src)}" alt="Media" />`;
    const isAlbum = state.images.length > 1;
    counterEl.classList.toggle('hidden', !isAlbum);
    prevBtn.classList.toggle('hidden', !isAlbum);
    nextBtn.classList.toggle('hidden', !isAlbum);
    if (isAlbum) counterEl.textContent = `${state.idx + 1}/${state.images.length}`;
  }

  // Пролистать альбом внутри лайтбокса (стрелки заметно дальше от картинки, чем в посте)
  window.lightboxGoSlide = function(dir, event) {
    if (event) event.stopPropagation();
    const state = window.lightboxState;
    if (!state || state.images.length <= 1) return;
    state.idx = (state.idx + dir + state.images.length) % state.images.length;
    renderLightboxSlide();
    // Синхронизируем со слайдом внутри поста, чтобы при закрытии лайтбокса
    // на посте осталось то же фото.
    window.reelAlbumIndexes[state.msgId] = state.idx;
    const frame = document.getElementById(`albumFrame_${state.msgId}`);
    if (frame) {
      const src = state.images[state.idx];
      const isVideo = src.startsWith('data:video/') || src.includes('.mp4') || src.includes('.webm');
      frame.innerHTML = isVideo
        ? `<video controls src="${escapeHtml(src)}"></video>`
        : `<img src="${escapeHtml(src)}" alt="Media" onclick="openAlbumLightbox('${state.msgId}', event)" />`;
      frame.parentElement.querySelectorAll('.album-dot').forEach((dot, i) => dot.classList.toggle('active', i === state.idx));
    }
  };

  window.closeAlbumLightbox = function() {
    document.getElementById('albumLightbox').classList.remove('show');
    document.getElementById('albumLightboxMedia').innerHTML = '';
    document.body.style.overflow = '';
    window.lightboxState = null;
  };

  // Отрисовать сетку фотографий на странице "Фото"

  // =====================================================================
  //  ХЭШТЕГИ И ПОИСК ПО ЛЕНТЕ
  // =====================================================================
  // Есть ли у поста такой хэштег (без учёта регистра, без «#»)
  function postHasTag(msg, tag) {
    const t = String(tag || '').replace(/^#/, '').toLowerCase();
    if (!t) return false;
    return extractHashtags(parsePostContent(msg)).tags.some(x => x.toLowerCase() === t);
  }

  // Подходит ли пост под текстовый запрос (название, описание, хэштеги)
  function postMatchesQuery(msg, query) {
    const q = String(query || '').toLowerCase().trim().replace(/^#/, '');
    if (!q) return true;
    const parsed = extractHashtags(parsePostContent(msg));
    return (parsed.title || '').toLowerCase().includes(q)
      || (parsed.desc || '').toLowerCase().includes(q)
      || parsed.tags.some(x => x.toLowerCase().includes(q));
  }

  // Сбросить поиск в шапке (поле, подсказки, раскрытую строку)
  function resetHeaderSearch() {
    searchQuery = '';
    document.querySelectorAll('.search-input').forEach(inp => { if (inp.id !== 'userSearchInput' && inp.id !== 'followModalSearchInput') inp.value = ''; });
    const dd = document.getElementById('smartSearchDropdown');
    if (dd) { dd.style.display = 'none'; dd.innerHTML = ''; }
    if (window.toggleHeaderSearch) window.toggleHeaderSearch(false);
  }

  // Перейти в ленту и оставить в ней только посты с этим хэштегом
  window.filterByHashtag = function (tag) {
    const t = String(tag || '').replace(/^#/, '').trim();
    if (!t) return;
    currentFeedHashtag = t.toLowerCase();
    currentFeedHashtagLabel = t;
    currentFeedQuery = '';
    // Чтобы ничего не скрылось из-за ранее выбранных фильтров ленты — сбрасываем тип и период
    currentFeedType = 'all';
    currentFeedTime = 'all_time';
    const setLabel = (labelId, menuId, text) => {
      const l = document.getElementById(labelId); if (l) l.textContent = text;
      const m = document.getElementById(menuId);
      if (m) Array.from(m.children).forEach((it, i) => it.classList.toggle('active', i === (menuId === 'dropdownTimeMenu' ? 4 : 0)));
    };
    setLabel('btnTypeLabel', 'dropdownTypeMenu', 'Всё');
    setLabel('btnTimeLabel', 'dropdownTimeMenu', 'Всё время');
    resetHeaderSearch();
    if (viewPostModal && viewPostModal.classList.contains('show')) closeViewPostModal();
    switchTab('photos');
    window.scrollTo(0, 0);
  };

  // «Все результаты по …» из выпадашки поиска
  window.showAllSearchResults = function (query) {
    const q = String(query || '').trim();
    if (!q) return;
    currentFeedQuery = q;
    currentFeedHashtag = '';
    currentFeedType = 'all';
    currentFeedTime = 'all_time';
    const tl = document.getElementById('btnTypeLabel'); if (tl) tl.textContent = 'Всё';
    const ml = document.getElementById('btnTimeLabel'); if (ml) ml.textContent = 'Всё время';
    ['dropdownTypeMenu', 'dropdownTimeMenu'].forEach(id => {
      const m = document.getElementById(id);
      if (m) Array.from(m.children).forEach((it, i) => it.classList.toggle('active', i === (id === 'dropdownTimeMenu' ? 4 : 0)));
    });
    resetHeaderSearch();
    switchTab('photos');
    window.scrollTo(0, 0);
  };

  // Снять фильтр по хэштегу / запросу
  window.clearFeedFilter = function () {
    currentFeedHashtag = '';
    currentFeedHashtagLabel = '';
    currentFeedQuery = '';
    renderPhotosGrid();
  };

  // Показать/скрыть «чип» активного фильтра над лентой
  function updateFeedFilterChip() {
    const chip = document.getElementById('feedFilterChip');
    const txt = document.getElementById('feedFilterChipText');
    if (!chip || !txt) return;
    if (currentFeedHashtag) {
      txt.textContent = '#' + (currentFeedHashtagLabel || currentFeedHashtag);
      chip.style.display = 'inline-flex';
    } else if (currentFeedQuery) {
      txt.textContent = '«' + currentFeedQuery + '»';
      chip.style.display = 'inline-flex';
    } else {
      chip.style.display = 'none';
    }
  }

  // Enter/Space на хэштеге (доступность с клавиатуры)
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.classList && e.target.classList.contains('post-hashtag')) {
      e.preventDefault();
      window.filterByHashtag(e.target.dataset.tag);
    }
  });

  window.changePhotoCardAlbum = function(postId, direction, event) {
    if (event) event.stopPropagation();
    const post = currentMessagesList.find(item => item.id === postId);
    if (!post) return;
    const images = getPostImages(post);
    if (images.length < 2) return;
    window.photoCardAlbumIndexes = window.photoCardAlbumIndexes || {};
    const current = window.photoCardAlbumIndexes[postId] || 0;
    window.photoCardAlbumIndexes[postId] = (current + direction + images.length) % images.length;
    renderPhotosGrid();
  };

  function renderPhotosGrid() {
    const grid = document.getElementById('photosGrid');
    if (!grid) return;
    grid.innerHTML = '';
    const isUserAdmin = isAdmin();

    const getFeedMediaType = (m) => {
      const images = getPostImages(m);
      const src = String(m.image || images[0] || '').toLowerCase();
      if (images.length > 1) return 'album';
      if (!src || m.isTextOnly) return 'text';
      if (m.isExternalLink) return 'text';
      if (src.startsWith('data:video/') || src.includes('video') || /\.(mp4|webm|mov)(?:$|[?#])/.test(src)) return 'video';
      if (src.startsWith('data:audio/') || src.includes('audio') || /\.(mp3|wav|ogg)(?:$|[?#])/.test(src)) return 'audio';
      if (src.startsWith('data:image/') || src.includes('image') || /\.(jpg|jpeg|png|webp|gif)(?:$|[?#])/.test(src)) return 'image';
      return 'text';
    };

    let feedList = currentMessagesList.filter(m => m.accessMode !== 'link' && !isBlockedName(m.author));
    if (currentFeedType !== 'all') feedList = feedList.filter(m => getFeedMediaType(m) === currentFeedType);

    if (nxFeedSubsOnly) {
      const subs = (currentUserProfile && currentUserProfile.subscriptions) || [];
      feedList = feedList.filter(m => subs.includes(m.userId));
    }

    const now = Date.now();
    feedList = feedList.filter(m => {
      if (nxFeedSubsOnly) return true;
      const msgTime = m.createdAt?.toMillis() || m.localTime || now;
      const diffDays = (now - msgTime) / (1000 * 60 * 60 * 24);
      if (currentFeedTime === 'today') return diffDays <= 1;
      if (currentFeedTime === 'week') return diffDays <= 7;
      if (currentFeedTime === 'month') return diffDays <= 30;
      if (currentFeedTime === 'year') return diffDays <= 365;
      return true;
    });

    // Для сортировки по комментариям загружаем реальные размеры подколлекций
    // (старые публикации могут ещё не иметь счётчика в документе поста).
    if (currentFeedSort === 'comments' && !window.__nexoraFeedCommentCountsLoading) {
      const needCounts = feedList.filter(m => !Number.isFinite(Number(m.commentCount)) && !Number.isFinite(Number(m.commentsCount)) && !m._feedCommentCountLoaded).slice(0, 60);
      if (needCounts.length) {
        window.__nexoraFeedCommentCountsLoading = true;
        let cursor = 0;
        const workers = Array.from({length: 5}, async () => {
          while (cursor < needCounts.length) {
            const post = needCounts[cursor++];
            try {
              const snap = await db.collection('messages').doc(post.id).collection('comments').get();
              post.commentCount = snap.size;
            } catch (err) {
              post.commentCount = 0;
            }
            post._feedCommentCountLoaded = true;
          }
        });
        Promise.all(workers).then(() => {
          if (currentFeedSort === 'comments' && document.getElementById('photosPage')?.style.display !== 'none') renderPhotosGrid();
        }).finally(() => { window.__nexoraFeedCommentCountsLoading = false; });
      }
    }

    feedList.sort((a, b) => {
      const timeA = a.createdAt?.toMillis() || a.localTime || 0;
      const timeB = b.createdAt?.toMillis() || b.localTime || 0;
      const popA = getPostScore(a);
      const popB = getPostScore(b);

      const pinned = Number(nxIsPinned(b)) - Number(nxIsPinned(a));
      if (pinned) return pinned;
      if (nxFeedSubsOnly) return timeB - timeA;
      if (currentFeedSort === 'best') return popB - popA;
      if (currentFeedSort === 'likes') return getPostVoteCounts(b).votesUp - getPostVoteCounts(a).votesUp;
      if (currentFeedSort === 'newest') return timeB - timeA;
      if (currentFeedSort === 'views') return Number(b.views || 0) - Number(a.views || 0);
      if (currentFeedSort === 'comments') return Number(b.commentCount || b.commentsCount || 0) - Number(a.commentCount || a.commentsCount || 0);
      return timeB - timeA;
    });

    // «Не интересно»: скрываем авторов, которых пользователь скрыл на выбранный срок
    feedList = feedList.filter(m => !isAuthorHidden(m));

    // Фильтр по хэштегу / поисковому запросу
    if (currentFeedHashtag) {
      feedList = feedList.filter(m => postHasTag(m, currentFeedHashtag));
    }
    if (currentFeedQuery) {
      feedList = feedList.filter(m => postMatchesQuery(m, currentFeedQuery));
    }
    updateFeedFilterChip();

    if (feedList.length === 0 && (currentFeedHashtag || currentFeedQuery)) {
      grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--muted); font-size: 14px;">По этому запросу ничего не найдено.</div>`;
      return;
    }
    if (feedList.length === 0 && nxFeedSubsOnly) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--muted);">Здесь появятся посты авторов, на которых вы подпишетесь.</div>';
      return;
    }
    if (feedList.length === 0) {
      grid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--muted); font-size: 14px;">В ленте пока нет публикаций, подходящих под выбранные фильтры.</div>`;
      return;
    }

    // На экране по 20 карточек, остальное по кнопке
    const listKey = [currentFeedTime, currentFeedSort, currentFeedType, currentFeedHashtag, currentFeedQuery, nxFeedSubsOnly].join('|');
    if (listKey !== nxFeedKey) { nxFeedKey = listKey; nxFeedShown = 20; }
    const hasMore = feedList.length > nxFeedShown || nxSnapshotFull;
    feedList.slice(0, nxFeedShown).forEach(p => {
      const type = getFeedMediaType(p);
      const parsed = extractHashtags(parsePostContent(p));
      const images = getPostImages(p);
      const src = escapeHtml(p.image || images[0] || '');
      const hidden = !!p.isNSFW && !window.revealedNsfwIds.has(p.id);
      const card = document.createElement('article');
      card.className = 'nx-card';
      card.onclick = () => openViewPostModal(p.id, feedList);

      let media;
      if (type === 'video') media = `<video src="${src}#t=0.1" muted playsinline preload="metadata"></video>`;
      else if (type === 'audio') media = '<span class="nx-card-text">♫ Аудио</span>';
      else if (p.isExternalLink) media = '<span class="nx-card-text">Файл по ссылке</span>';
      else if (type === 'text') media = `<span class="nx-card-text">${escapeHtml(parsed.title || parsed.desc || 'Текстовый пост')}</span>`;
      else media = `<img src="${src}" loading="lazy" alt="">`;

      const badge = images.length > 1
        ? `<span class="nx-card-badge"><svg viewBox="0 0 24 24"><rect x="3" y="7" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/></svg>${images.length}</span>`
        : type === 'video' ? '<span class="nx-card-badge"><svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z"/></svg>Видео</span>' : '';
      const avatar = p.avatarUrl ? `<img src="${escapeHtml(p.avatarUrl)}" alt="">` : escapeHtml((p.author || 'A')[0].toUpperCase());
      const tags = (parsed.tags || []).length ? hashtagsHTML(parsed.tags, 'nx-card-tags') : '';

      card.innerHTML = `
        <div class="nx-card-media">
          <div class="nx-card-inner${hidden ? ' nsfw-blurred' : ''}" data-nsfw-media="${p.id}">${media}</div>
          ${hidden ? `<span class="nx-card-eye" data-nsfw-overlay="${p.id}" title="Скрытый материал"><svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/></svg></span>` : ''}
          ${p.hidden ? `<button type="button" class="nx-card-pin" style="top:auto;bottom:10px" onclick="event.stopPropagation(); nxHidePost('${p.id}', false)">Скрыт · вернуть</button>` : ''}
          ${nxIsPinned(p) ? '<span class="nx-card-pin">📌 Закреплено</span>' : ''}
          ${badge}
          ${isUserAdmin ? `<button type="button" class="nx-card-delete" title="Удалить пост" onclick="event.stopPropagation(); deleteMessage('${p.id}')">✕</button>` : ''}
        </div>
        <div class="nx-card-body">
          <div class="nx-card-author">
            <span class="nx-card-avatar">${avatar}</span>
            ${getUserBadgeHTML(p.userId)}
            <span class="nx-card-name">${escapeHtml(p.author || 'Пользователь')}</span>
            <button type="button" class="nx-card-menu" aria-label="Ещё" onclick="openPostMenu(event, '${p.id}')">⋮</button>
          </div>
          <div class="nx-card-title">${escapeHtml(parsed.title)}</div>
          ${parsed.desc ? `<div class="nx-card-desc">${richText(parsed.desc)}</div>` : ''}
          ${tags}
          <div class="nx-card-foot">
            <span title="Просмотры"><svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>${Number(p.views) || 0}</span>
            <span title="Лайки"><svg viewBox="0 0 24 24"><path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/></svg>${getPostVoteCounts(p).votesUp}</span>
            <span title="Комментарии"><svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><b data-comments="${p.id}">0</b></span>
            <time>${escapeHtml(formatMessageTime(p.createdAt, p.localTime).display)}</time>
          </div>
        </div>`;
      grid.appendChild(card);
      nxShowCommentCount(p, card);
    });
    if (hasMore) {
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'nx-more';
      more.textContent = 'Показать ещё';
      more.onclick = () => {
        nxFeedShown += 20;
        if (feedList.length < nxFeedShown && nxSnapshotFull) { nxLimit += 100; nxSubscribeMessages(); }
        renderPhotosGrid();
      };
      grid.appendChild(more);
    }
  }

  // =====================================================================
  //  Меню «⋮» на карточке поста: Сохранить / Скопировать ссылку /
  //  Не интересно (скрыть автора на срок) / Пожаловаться
  // =====================================================================
  const HIDDEN_AUTHORS_KEY = 'discoragen_hidden_authors';
  const SAVED_POSTS_KEY = 'discoragen_saved_posts';

  function authorKeyOf(p) { return p.userId ? String(p.userId) : 'n:' + (p.author || ''); }

  function loadHiddenAuthors() {
    try {
      const o = JSON.parse(localStorage.getItem(HIDDEN_AUTHORS_KEY) || '{}');
      return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {};
    } catch (e) { return {}; }
  }
  function saveHiddenAuthors(o) {
    try { localStorage.setItem(HIDDEN_AUTHORS_KEY, JSON.stringify(o)); } catch (e) {}
  }
  // until === 0 — навсегда; иначе метка времени, когда автор снова появится
  function isAuthorHidden(p) {
    const all = loadHiddenAuthors();
    const key = authorKeyOf(p);
    const e = all[key];
    if (!e) return false;
    if (e.until === 0 || e.until > Date.now()) return true;
    delete all[key];
    saveHiddenAuthors(all);
    return false;
  }
  window.unhideAllAuthors = function () {
    saveHiddenAuthors({});
    renderPhotosGrid();
    showToast('Скрытые авторы снова в ленте');
  };

  function loadSavedPosts() {
    try {
      const a = JSON.parse(localStorage.getItem(SAVED_POSTS_KEY) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function toggleSavedPost(id) {
    const list = loadSavedPosts();
    const i = list.indexOf(id);
    if (i === -1) list.push(id); else list.splice(i, 1);
    try { localStorage.setItem(SAVED_POSTS_KEY, JSON.stringify(list)); } catch (e) {}
    showToast(i === -1 ? 'Пост сохранён' : 'Пост убран из сохранённых');
    // Вкладка «Сохранённые» в профиле могла быть открыта в этот момент
    if (typeof currentProfileTab !== 'undefined' && currentProfileTab === 'saved') renderCurrentProfilePosts();
  }
  window.toggleSavedPost = toggleSavedPost; // используется кнопкой закладки в открытом посте

  // ---------- Вкладка «Оценки» в профиле: посты, за которые голосовал ⬆/⬇ или ставил эмодзи-реакцию ----------
  // Голоса лежат в localStorage как postvote_<id> ('up'/'down') и voted_<id>_<emoji> ('true') —
  // отдельного реестра айдишников нет, поэтому собираем его сканированием ключей.
  function getRatedPostIds() {
    const ids = new Set();
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (key.startsWith('postvote_')) {
        ids.add(key.slice('postvote_'.length));
      } else if (key.startsWith('voted_') && localStorage.getItem(key) === 'true') {
        // формат ключа: voted_<id>_<emoji>, у эмодзи может быть внутри "_" не бывает, но на всякий
        // случай отрежем последний "_..." сегмент как эмодзи
        const rest = key.slice('voted_'.length);
        const lastUnderscore = rest.lastIndexOf('_');
        if (lastUnderscore > 0) ids.add(rest.slice(0, lastUnderscore));
      }
    }
    return ids;
  }

  // ---------- Вкладка «Комментарии» в профиле: локальная история своих комментариев ----------
  const MY_COMMENTS_KEY = 'discoragen_my_comments';
  const MY_COMMENTS_LIMIT = 300;

  function loadMyComments() {
    try {
      const a = JSON.parse(localStorage.getItem(MY_COMMENTS_KEY) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function addMyComment(msgId, text) {
    const list = loadMyComments();
    list.push({ msgId, text, ts: Date.now() });
    while (list.length > MY_COMMENTS_LIMIT) list.shift();
    try { localStorage.setItem(MY_COMMENTS_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function closePostMenu() {
    const m = document.getElementById('postMenu');
    if (m) m.remove();
    document.querySelectorAll('.photo-menu-btn.active, .gb-menu-btn.active').forEach(b => b.classList.remove('active'));
  }

  window.openPostMenu = function (ev, postId) {
    ev.stopPropagation();
    ev.preventDefault();
    const btn = ev.currentTarget;
    const wasOpenForThis = btn.classList.contains('active');
    closePostMenu();
    if (wasOpenForThis) return;

    // закрываем остальные выпадашки шапки/ленты, чтобы не наслаиваться
    document.querySelectorAll('.custom-dropdown-menu').forEach(m => m.classList.remove('show'));
    const sd = document.getElementById('smartSearchDropdown');
    if (sd) sd.style.display = 'none';

    const post = currentMessagesList.find(m => m.id === postId);
    if (!post) return;
    const saved = loadSavedPosts().includes(postId);

    const menu = document.createElement('div');
    menu.id = 'postMenu';
    menu.className = 'post-menu';
    menu.onclick = e => e.stopPropagation();
    menu.innerHTML = `
      <button type="button" class="post-menu-item" data-act="save">
        <svg viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"${saved ? ' fill="currentColor"' : ''}/></svg>
        <span>${saved ? 'Убрать из сохранённых' : 'Сохранить'}</span>
      </button>
      <button type="button" class="post-menu-item" data-act="copy">
        <svg viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11 4.93"/><path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07L13 19.07"/></svg>
        <span>Скопировать ссылку</span>
      </button>
      <div class="post-menu-sep"></div>
      <button type="button" class="post-menu-item" data-act="hide">
        <svg viewBox="0 0 24 24"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
        <span>Не интересно<small>Скрыть автора из ленты — выбрать срок</small></span>
      </button>
      <button type="button" class="post-menu-item danger" data-act="report">
        <svg viewBox="0 0 24 24"><path d="M4 21V4"/><path d="M4 4h14l-2.5 4L18 12H4"/></svg>
        <span>Пожаловаться</span>
      </button>`;
    document.body.appendChild(menu);
    btn.classList.add('active');

    // позиция: под кнопкой, прижато к её правому краю, в пределах экрана
    const r = btn.getBoundingClientRect();
    const mw = menu.offsetWidth, mh = menu.offsetHeight;
    let left = Math.min(Math.max(8, r.right - mw), window.innerWidth - mw - 8);
    let top = r.bottom + 6;
    if (top + mh > window.innerHeight - 8) top = Math.max(8, r.top - mh - 6);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';

    menu.querySelectorAll('.post-menu-item').forEach(item => {
      item.onclick = () => {
        const act = item.getAttribute('data-act');
        closePostMenu();
        if (act === 'save') toggleSavedPost(postId);
        else if (act === 'copy') copyPostLink(postId);
        else if (act === 'hide') openNotInterestedModal(postId);
        else if (act === 'report') reportMessage(postId);
      };
    });
  };

  document.addEventListener('click', closePostMenu);
  window.addEventListener('resize', closePostMenu);
  window.addEventListener('scroll', closePostMenu, true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closePostMenu(); closeNotInterestedModal(); }
  });

  // ---------- Окно «Не интересно» ----------
  const NI_DURATIONS = [
    { days: 1,  label: '1 день' },
    { days: 7,  label: '7 дней' },
    { days: 14, label: '14 дней' },
    { days: 30, label: '30 дней' },
    { days: 0,  label: 'Навсегда' }
  ];

  function closeNotInterestedModal() {
    const o = document.getElementById('niOverlay');
    if (o) o.remove();
  }

  window.openNotInterestedModal = function (postId) {
    const post = currentMessagesList.find(m => m.id === postId);
    if (!post) return;
    closeNotInterestedModal();

    const name = post.author || 'автора';
    let chosen = 30;

    const overlay = document.createElement('div');
    overlay.id = 'niOverlay';
    overlay.className = 'ni-overlay';
    overlay.innerHTML = `
      <div class="ni-box" role="dialog" aria-modal="true" aria-label="Не интересно">
        <div class="ni-head">
          <div class="ni-title">Не интересно</div>
          <button type="button" class="ni-close" aria-label="Закрыть">✕</button>
        </div>
        <div class="ni-body">
          <div class="ni-note"><b>Посты ${escapeHtml(name)} пропадут из вашей ленты.</b> Профиль, поиск и прямые ссылки останутся доступными. Автор об этом не узнает.</div>
          <div class="ni-label">На какой срок скрыть</div>
          <div class="ni-options">
            ${NI_DURATIONS.map(d => `
              <label class="ni-opt${d.days === chosen ? ' selected' : ''}" data-days="${d.days}">
                <input type="radio" name="niDuration" value="${d.days}"${d.days === chosen ? ' checked' : ''}>
                <span class="ni-radio"></span>
                <span>${d.label}</span>
              </label>`).join('')}
          </div>
          <button type="button" class="ni-submit">Скрыть</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    overlay.addEventListener('click', e => { if (e.target === overlay) closeNotInterestedModal(); });
    overlay.querySelector('.ni-close').onclick = closeNotInterestedModal;
    overlay.querySelectorAll('.ni-opt').forEach(opt => {
      opt.addEventListener('click', () => {
        chosen = Number(opt.getAttribute('data-days'));
        overlay.querySelectorAll('.ni-opt').forEach(o => o.classList.toggle('selected', o === opt));
      });
    });
    overlay.querySelector('.ni-submit').onclick = () => {
      const all = pruneHiddenAuthors();
      if (!all[authorKeyOf(post)] && Object.keys(all).length >= HIDDEN_AUTHORS_LIMIT) {
        showToast('Можно скрыть не больше ' + HIDDEN_AUTHORS_LIMIT + ' авторов. Освободите место в Настройках', 'error');
        return;
      }
      all[authorKeyOf(post)] = {
        name: post.author || '',
        until: chosen === 0 ? 0 : Date.now() + chosen * 86400000
      };
      saveHiddenAuthors(all);
      closeNotInterestedModal();
      const lbl = (NI_DURATIONS.find(d => d.days === chosen) || {}).label || '';
      showToast(chosen === 0
        ? `Посты ${name} скрыты из ленты навсегда`
        : `Посты ${name} скрыты из ленты: ${lbl}`);
      renderPhotosGrid();
    };
  };

  // ---------- Окно со ссылкой после публикации «только по ссылке» ----------
  window.openPostLinkModal = function (postId) {
    const old = document.getElementById('plOverlay');
    if (old) old.remove();
    const link = getPostLink(postId);
    const overlay = document.createElement('div');
    overlay.id = 'plOverlay';
    overlay.className = 'ni-overlay';
    overlay.innerHTML = `
      <div class="ni-box" role="dialog" aria-modal="true" aria-label="Пост опубликован">
        <div class="ni-head">
          <div class="ni-title">Пост опубликован</div>
          <button type="button" class="ni-close" aria-label="Закрыть">✕</button>
        </div>
        <div class="ni-body">
          <div class="ni-note"><b>Этот пост не виден в ленте.</b> Открыть его можно только по ссылке — отправьте её тем, кому хотите показать. Свою ссылку потом можно скопировать в профиле, в списке ваших постов.</div>
          <div class="ni-label">Ссылка на пост</div>
          <input type="text" class="pl-input" readonly value="${escapeHtml(link)}">
          <button type="button" class="ni-submit pl-copy">Скопировать ссылку</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    overlay.querySelector('.ni-close').onclick = close;
    const input = overlay.querySelector('.pl-input');
    input.addEventListener('focus', () => input.select());
    overlay.querySelector('.pl-copy').onclick = () => {
      copyTextToClipboard(link).then(() => showToast('Ссылка на пост скопирована в буфер обмена!'))
        .catch(() => { input.focus(); input.select(); showToast('Выделите ссылку и скопируйте вручную', 'error'); });
    };
  };

  // ---------- Настройки: скрытые авторы ----------
  const HIDDEN_AUTHORS_LIMIT = 500;

  function pruneHiddenAuthors() {
    const all = loadHiddenAuthors();
    let changed = false;
    Object.keys(all).forEach(k => {
      const e = all[k];
      if (!e || (e.until !== 0 && !(e.until > Date.now()))) { delete all[k]; changed = true; }
    });
    if (changed) saveHiddenAuthors(all);
    return all;
  }

  function hiddenUntilLabel(e) {
    if (e.until === 0) return 'навсегда';
    const d = new Date(e.until);
    const left = Math.max(1, Math.ceil((e.until - Date.now()) / 86400000));
    return 'до ' + d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) + ' · осталось ' + left + ' дн.';
  }

  function renderHiddenAuthorsPane() {
    const pane = document.getElementById('stPaneHidden');
    if (!pane) return;
    const all = pruneHiddenAuthors();
    const keys = Object.keys(all);
    const list = keys.length === 0
      ? `<div class="st-empty"><b>Вы никого не скрывали</b><span>Нажмите «⋮» → «Не интересно» на посте в ленте.</span></div>`
      : `<div class="st-list">${keys.map(k => {
          const e = all[k];
          const nm = e.name || 'автор';
          return `<div class="st-row">
            <div class="st-avatar">${escapeHtml(nm[0] || '?').toUpperCase()}</div>
            <div class="st-row-info"><div class="st-row-name">@${escapeHtml(nm)}</div><div class="st-row-sub">${escapeHtml(hiddenUntilLabel(e))}</div></div>
            <button type="button" class="st-unhide" data-key="${escapeHtml(k)}">Вернуть</button>
          </div>`;
        }).join('')}</div>`;
    pane.innerHTML = `
      <div class="st-pane-title">Скрытые авторы <span class="st-count">${keys.length} из ${HIDDEN_AUTHORS_LIMIT}</span></div>
      <div class="st-pane-desc">Их посты не показываются в ленте. Статус снимается сам, когда истечёт выбранный срок; «навсегда» — только вручную. Авторы об этом не узнают.</div>
      ${list}`;
    pane.querySelectorAll('.st-unhide').forEach(btn => {
      btn.onclick = () => {
        const store = loadHiddenAuthors();
        delete store[btn.getAttribute('data-key')];
        saveHiddenAuthors(store);
        renderHiddenAuthorsPane();
        renderPhotosGrid();
        showToast('Автор снова в ленте');
      };
    });
  }

  document.addEventListener('keydown', e => { if (e.key === 'Escape' && settingsModal.classList.contains('show')) closeSettingsModal(); });

  // Экранировать спецсимволы HTML, чтобы избежать XSS
  // ИСПРАВЛЕНО (безопасность): раньше escapeHtml не экранировал кавычки ' и " —
  // это позволяло вырваться из onclick="...('${...}')" через ник/текст и выполнить
  // произвольный JS (stored XSS). Теперь экранируются все опасные для HTML/атрибутов символы.
  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Текст со стикерами: сначала экранируем HTML, потом превращаем токены :st_xxx: в картинки
  function richText(text) {
    const safe = escapeHtml(text);
    return window.Stickers ? window.Stickers.render(safe) : safe;
  }

  window.togglePicker = function(id) {
    document.querySelectorAll('.emoji-picker-popup').forEach(p => {
      if (p.id !== `picker-${id}`) p.classList.remove('show');
    });
    const picker = document.getElementById(`picker-${id}`);
    if (picker) picker.classList.toggle('show');
  };

  window.handleReaction = function(id, emoji) {
    const voteKey = `voted_${id}_${emoji}`;
    const hasVoted = localStorage.getItem(voteKey) === 'true';

    let totalUserVotesOnMsg = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(`voted_${id}_`) && localStorage.getItem(key) === 'true') {
        totalUserVotesOnMsg++;
      }
    }

    const msgRef = db.collection('messages').doc(id);

    db.runTransaction(async (transaction) => {
      const doc = await transaction.get(msgRef);
      if (!doc.exists) return;
      let reactions = doc.data().reactions || {};

      if (hasVoted) {
        reactions[emoji] = (reactions[emoji] || 1) - 1;
        if (reactions[emoji] <= 0) delete reactions[emoji];
        transaction.update(msgRef, { reactions });
        localStorage.removeItem(voteKey);
      } else {
        if (totalUserVotesOnMsg >= maxReactionsForMe()) throw new Error('LIMIT_REACHED');
        reactions[emoji] = (reactions[emoji] || 0) + 1;
        transaction.update(msgRef, { reactions });
        localStorage.setItem(voteKey, 'true');
      }
    }).then(() => {
      const likeCountEl = document.getElementById(`reel_like_count_${id}`);
      if (likeCountEl) {
        db.collection('messages').doc(id).get().then(doc => {
          if (doc.exists) {
            const r = doc.data().reactions || {};
            likeCountEl.textContent = r['👍'] || r['❤'] || 0;
          }
        });
      }
      // Если сейчас открыт просмотр поста (reel), обновляем эмодзи-реакции на нём
      const reelCardEl = document.getElementById(`reel_card_${id}`);
      if (reelCardEl && typeof reelsAllPosts !== 'undefined') {
        db.collection('messages').doc(id).get().then(doc => {
          if (doc.exists) {
            const idx = reelsAllPosts.findIndex(m => m.id === id);
            if (idx !== -1) {
              reelsAllPosts[idx] = { id: doc.id, ...doc.data() };
              if (idx === reelsCurrentIndex) renderReelCard(idx);
            }
          }
        });
      }
      // Уведомление автору поста о новой реакции (лайке), только при добавлении, не при снятии
      if (!hasVoted && (emoji === '👍' || emoji === '❤')) {
        const currentUser = auth.currentUser;
        const myName = currentUserProfile ? currentUserProfile.username : 'Гость';
        db.collection('messages').doc(id).get().then(doc => {
          if (!doc.exists) return;
          const authorId = doc.data().userId;
          if (authorId && (!currentUser || authorId !== currentUser.uid)) {
            sendPersonalNotification(authorId, 'like', 'Новая реакция', `${myName} оценил(а) ваш пост`);
          }
        }).catch(() => {});
      }
    }).catch(err => {
      console.error(err);
      if (err.message === 'LIMIT_REACHED') {
        showToast(`Вы можете поставить максимум ${maxReactionsForMe()} реакции на один пост!`, 'error');
      } else {
        showToast('Ошибка реакции', 'error');
      }
    });
  }

  // Максимально доступное число реакций для текущего пользователя (зависит от подписки)
  function maxReactionsForMe() {
    if (!currentUserProfile || !currentUserProfile.subTier || !currentUserProfile.subExpiresAt || currentUserProfile.subExpiresAt <= Date.now()) return 3;
    return currentUserProfile.subTier === 'premium' ? 8 : 5;
  }

  // ===================== СТИКЕРЫ: доступ к паку (Lite / Premium / админ) =====================
  function hasStickerPackAccess() {
    if (isAdmin()) return true;
    const p = currentUserProfile;
    return !!(p && (p.subTier === 'lite' || p.subTier === 'premium') && p.subExpiresAt && p.subExpiresAt > Date.now());
  }
  if (window.Stickers) {
    window.Stickers.init({
      hasAccess: hasStickerPackAccess,
      onLocked: () => { if (typeof window.openSubscriptionModal === 'function') window.openSubscriptionModal(); },
      toast: (msg, type) => showToast(msg, type)
    });
  }

// ============================================================================
// === NEXORA 2.0: АРКАДА (локальные ежедневные мини-игры) ===
// Важно: localStorage не является античитом и не используется для серверных наград.
// ============================================================================
function getNexoraSubscriptionTier(profile) {
  const p = profile || {};
  const expiry = Number(p.subExpiresAt || 0);
  if (!expiry || expiry <= Date.now()) return 'free';
  return p.subTier === 'premium' ? 'premium' : (p.subTier === 'lite' ? 'lite' : 'free');
}
function hasNexoraFeature(profile, feature) {
  const tier = getNexoraSubscriptionTier(profile);
  const lite = ['subscriptionBadge','basicNickColors','liteAvatarFrame','profileThemes','onePinnedPost','extendedStats'];
  const premium = ['customNickColor','animatedAvatarFrame','threePinnedPosts','profileCover','nickEffects','premiumCommentBadge','exclusiveAchievements','advancedStats','premiumClub','priorityModeration'];
  if (tier === 'free') return false;
  return lite.includes(feature) || (tier === 'premium' && premium.includes(feature));
}
window.hasNexoraFeature = hasNexoraFeature;

function nxIsSafeNickColor(value, premium) {
  if (!value) return true;
  const v = String(value).trim();
  const basic = ['#3b82f6','#22c55e','#f472b6'];
  if (basic.includes(v.toLowerCase())) return true;
  if (!premium) return false;
  return /^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(v) ||
    /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(v) ||
    /^linear-gradient\(\s*(?:[0-9]{1,3}deg\s*,\s*)?(?:#[0-9a-f]{3,8}|rgba?\([0-9.,%\s]+\))\s*,\s*(?:#[0-9a-f]{3,8}|rgba?\([0-9.,%\s]+\))(?:\s*,\s*(?:#[0-9a-f]{3,8}|rgba?\([0-9.,%\s]+\)))*\s*\)$/i.test(v);
}
function setupNexoraProfileCustomization(profile) {
  const tier = getNexoraSubscriptionTier(profile);
  const themeSection = document.getElementById('nxProfileThemeSection');
  const coverSection = document.getElementById('nxProfileCoverSection');
  const effectSection = document.getElementById('nxNickEffectSection');
  if (themeSection) themeSection.style.display = tier === 'free' ? 'none' : 'block';
  if (coverSection) coverSection.style.display = hasNexoraFeature(profile, 'profileCover') ? 'block' : 'none';
  if (effectSection) effectSection.style.display = hasNexoraFeature(profile, 'nickEffects') ? 'block' : 'none';
  const hint = document.getElementById('nxProfileThemeHint');
  if (hint) hint.textContent = tier === 'premium' ? '(Lite + Premium)' : '(Lite)';
  const style = profile.profileStyle || {};
  const theme = document.getElementById('nxProfileThemeInput');
  const cover = document.getElementById('nxProfileCoverInput');
  if (theme) theme.value = ['default','violet','ocean','ember'].includes(style.theme) ? style.theme : 'default';
  if (cover) cover.value = typeof style.coverUrl === 'string' ? style.coverUrl : '';
  const effect = document.getElementById('nxNickEffectInput');
  if (effect) effect.value = ['none','neon','glow','shimmer','gradient'].includes(style.nickEffect) ? style.nickEffect : 'none';
}

const NX_ARCADE_QUIZ = [
  { q: 'Как называется столица Японии?', a: ['Киото','Токио','Осака'], c: 1 },
  { q: 'Сколько сторон у шестиугольника?', a: ['5','6','8'], c: 1 },
  { q: 'Какая планета известна как Красная планета?', a: ['Венера','Марс','Юпитер'], c: 1 },
  { q: 'Какой океан самый большой?', a: ['Атлантический','Индийский','Тихий'], c: 2 },
  { q: 'Сколько минут в двух часах?', a: ['100','120','150'], c: 1 }
];
const NX_ARCADE_WORDS = ['ПТИЦА','РАДИО','МЕТРО','КНИГА','САЛЮТ','ЗЕБРА','КРОНА'];
// Допустимые варианты — только слова из словаря. Это одновременно отсекает
// случайный набор букв и любые нецензурные/оскорбительные варианты.
const NX_WORD_ALLOWED = new Set((
`птица крона аборт абзац абрик абрис аванс август автор агент адрес азарт азиат айран акция аккорд акрил акулы алмаз аллея альбом амбар ангел анонс ангар анкета антенна апрель арбуз арена армия архив астма атака атлас аудит афиша бабка бабье бабуш бакен балет балка банка банан барак барин барка барон басня батон башня бедро белка белый берег берёза билет биржа бирка бирюз бирка битва благо бланк блоха блеск блуза бобёр богач бокал болид бонус борец борода бочка брасл братство бремя бровь брус буква булка бумага бурка буря бытие вагон валет валик валун ванна вата ватка вахта ведро вежда вектор венец веник веранда верба верфь весна ветер ветка вечер вещь взвод взнос взрыв визит вилка винт вираж вирус виски виток вишня вклад вокал волна волос вопрос ворота восток выход выезд вызов выбор выгода газон гайка галка гамак гараж гарем гений герб герой гиря глина глобус глотка гнездо гонка горка город горох горсть гости график гроза группа груша грунт губка гуашь давка дамба дачка дебют девиз декабрь декор дело демон день деспот деталь диван диво дикарь диплом дискит диск дичь длина добор довод дождь дозор доллар домен домик донор доска досуг драма дрель дрозд друид дубль дуэль дупло дыра дятел евнух енот жажда жалюзи жезл желоб жемчуг жердь живот жилет жираф жнец жребий жрица жук журавль завал завод загар загон загадка загиб заезд закон залив залог замок запас запад запах запал заря заряд заслон затея зачет звено зверь звезда звено зебра зевок земля зенит зефир зерно зима злоба знаток зодчий зомби зонт зрачок зразы зразы зять ива игла игра идеал идея изба излом износ изыск изъян изюм икона иллюзия имидж иней инжир искра исток июль июнь кабан кабель кабина каблук кадет казак казна казус кайма какао калий камень камин камыш канал канат капля карась карман карта касса катер качка кашель кашпо кедр кепка кефир киви кино кисть китов клад класс клетка клеть книга кнопка ковёр ковш кожа козёл кокон колба колено колея комар комета комик комод конец конус копия копна коралл корень корма коробка корона космос костёр котёл котик кошка краб кран краска красно кратер кредит кресло крыло крыша кубик кузов кулак кулон купол курок кусты кухня кювет лавка лавр лагерь лазер лайка лакей лампа лапка лапша ларёк ласты латунь лауреат левша легенда ледник лекарь лента лепка леска лето лимон линия листок литр лобби лодка ложка локон лотос лужа лунка лупа лучик льдина любка лютик магазин майка майор макет маляр манго манеж манер манок марка маска масло мастер матч мафия маяк медаль медик медиа медяк мелочь месяц метро мечта мешок минус мирок миска митинг модель модем молот молоко монета мороз мотор муфта муха музыка мысль набор навес навык награда надзор нажим наука невод неделя нектар нерпа нервы нефть низка нитка ножка норка норма носок ночка номер ноябрь обвал обвод обгон обида объект облик облако обман обмен обморок обнова обрез обрыв обруч обзор обстрел обтяг овал огонь ограда огрех огурец одёжа озеро оклад округ октябрь омлет опека опора опрос орган орден орёл орех осень осина отбор ответ отель отряд отрыв отток охота очаг очерк ошибка павлин пакет палец палка палуба пальто память панно папка паром парта пароль парус пасха патрон пауза паук пафос пекарь пена пенал пенка перец период перо песня песок петля печка пещера пиала пижама пила пилот пионер пирог письмо питон плащ плита плотник повод погода поезд покой полёт полка полог польза помидор помост помпа пони порог порох портрет посев посуда почва почта почёт пояс правая право праздник предел предмет призма приказ принц природа проба провод проект проза пропуск просо пруд пружина пряжа пряник пудра пульт пункт пупок пушка пусто путевка работа равнина радуга радио радость разум район ракурс рамка ранец ранг ранец раунд рация реактор ребро реестр режим резец резина резон резюме рейка рельс ремень ремонт репка ресурс рецепт ритм робот роман ромашка роса росток рояль рубин рубка рубль рукав рулон ручей рыба рынок рысь рюкзак рядок салат салют салон салфет сахар свеча светофор свитер сводка север седло секта секция секунд селфи семга семья сенат сенокос сепия серия серый сироп сито скала сквер скелет склад скрипт скрипка скоба скотч скрепка скука слово смола смысл снег снегирь собака собор сова совок сокол солдат солома соната сонет сонник сопка сорт сосна сотня союз сонце спина спорт спора спуск среда стадо стаж сталь станок старт стена степь стриж струна ступня стыд судно сумка сумма сурок суслик сутки сфера схема сцена табак табло табор тайга тайна такси талия танец тапки тариф татарин театр текст телец тембр темп тенор тенор тепло термин термос тесак тесто тигр тигрёнок типаж тираж товар токарь толпа тонна топаз топот топор торец тоска точка трава трактор трасса трек тренд трепет треск трест трон труба трусы туфля туман тумба тупик турне турнир тыква угол уголь угроза удача узник узор уклад уклон укроп уксус улица умник умора ураган урна усмешка утка утро учёба учёный фактор факел фазан фаза файл факты фанат фарфор фасад фауна февраль ферма ферзь финиш фишка фокус форма форум фраза фрукт футбол фуражка фурор хакер халат хижина хитон хобби ходок холст хорда хорёк хотел хот-дог хохот цвет цена центр цепь цирк цитата цифра чайник часик часть чаша череп черта черёд чернила чердак черника честь число чулан чуток шалаш шапка шарик шасси шахта шедевр шёпот шило шина шишка школа шорох шоссе штука щавель щегол щенок щепка щиток щука экран эскиз эстрада этюд юноша яблоко ягода язык якорь январь
`).toLocaleUpperCase('ru-RU').split(/\s+/).filter(w => /^[А-ЯЁ]{5}$/.test(w)));
const NX_ARCADE_PRIZES = [{name:'Стартовый импульс',points:8},{name:'Энергия Nexora',points:8},{name:'Пиксельный буст',points:8},{name:'Серия побед',points:8},{name:'Золотой раунд',points:8},{name:'Легенда аркады',points:8},{name:'Удачный ход',points:8},{name:'Неоновый след',points:8}];
const nxTodayLocal = new Date();
const nxArcadeDateKey = `${nxTodayLocal.getFullYear()}-${String(nxTodayLocal.getMonth()+1).padStart(2,'0')}-${String(nxTodayLocal.getDate()).padStart(2,'0')}`;
const nxArcadeKey = 'nexora_arcade_v2_' + nxArcadeDateKey;
let nxArcadeState = (() => { try { return JSON.parse(localStorage.getItem(nxArcadeKey) || '{}'); } catch (_) { return {}; } })();
function nxArcadeSave() { try { localStorage.setItem(nxArcadeKey, JSON.stringify(nxArcadeState)); } catch (_) {} nxRenderTasks(); }
function nxRenderTasks() {
  const done = ['quizDone','wordDone','reactionDone'].filter(k => nxArcadeState[k]).length;
  const el = document.getElementById('nxDailyTasks');
  if (el) el.textContent = `Прогресс: ${done}/3 — ${nxArcadeState.quizDone ? 'викторина ✓' : 'викторина ·'} ${nxArcadeState.wordDone ? 'слово ✓' : 'слово ·'} ${nxArcadeState.reactionDone ? 'реакция ✓' : 'реакция ·'}. Отметки действуют только в этом браузере.`;
  [['nxQuestQuiz','quizDone'],['nxQuestWord','wordDone'],['nxQuestReaction','reactionDone'],['nxQuestWheel','wheelDone']].forEach(([id,key])=>{const node=document.getElementById(id);if(node)node.textContent=nxArcadeState[key]?'Выполнено ✓':'В процессе';});
}
function nxInitArcade() {
  const date = document.getElementById('nxArcadeDate');
  if (date) date.textContent = new Date().toLocaleDateString('ru-RU', { day:'numeric', month:'long', year:'numeric' });
  const idx = Math.floor(new Date(nxArcadeDateKey).getTime() / 86400000) % NX_ARCADE_QUIZ.length;
  const q = NX_ARCADE_QUIZ[(idx + NX_ARCADE_QUIZ.length) % NX_ARCADE_QUIZ.length];
  const prompt = document.getElementById('nxQuizPrompt');
  const opts = document.getElementById('nxQuizOptions');
  if (prompt) prompt.textContent = q.q;
  if (opts && !opts.dataset.ready) {
    opts.dataset.ready = '1';
    q.a.forEach((answer,i) => { const b=document.createElement('button'); b.type='button'; b.className='nx-arcade-option'; b.textContent=answer; b.disabled=!!nxArcadeState.quizDone; b.addEventListener('click',()=>nxAnswerQuiz(i,q.c,b)); opts.appendChild(b); });
  }
  const quizResult = document.getElementById('nxQuizResult');
  if (quizResult && nxArcadeState.quizDone) quizResult.textContent = nxArcadeState.quizCorrect ? 'Верно! Викторина отмечена на сегодня.' : 'Попытка уже использована сегодня.';
  const word = document.getElementById('nxWordInput');
  if (word) word.disabled = !!nxArcadeState.wordDone;
  const wordBtn = document.querySelector('.nx-word-row button');
  if (wordBtn) wordBtn.disabled = !!nxArcadeState.wordDone;
  if (document.getElementById('nxWordAttempts')) document.getElementById('nxWordAttempts').textContent = String(nxArcadeState.wordTries == null ? 6 : Math.max(0,6-nxArcadeState.wordTries));
  nxRenderWordBoard();
  if (document.getElementById('nxWordHistory')) document.getElementById('nxWordHistory').textContent = nxArcadeState.wordDone ? (nxArcadeState.wordWon ? 'Слово угадано! Отличная работа.' : 'Попытки закончились. Новое слово будет завтра.') : 'Заполни пять букв и проверь попытку.';
  const reactionArena = document.getElementById('nxReactionArena');
  if (reactionArena && nxArcadeState.reactionDone) { reactionArena.disabled = true; reactionArena.className = 'nx-reaction-arena is-done'; const label = document.getElementById('nxReactionLabel'); if (label) label.textContent = 'ИСПЫТАНИЕ ЗАВЕРШЕНО'; }
  const wheelBtn = document.getElementById('nxWheelBtn');
  if (wheelBtn) { wheelBtn.disabled = !!nxArcadeState.wheelDone; if(nxArcadeState.wheelDone) wheelBtn.textContent='Результат получен'; }
  if (nxArcadeState.wheelPrize && document.getElementById('nxWheelResult')) document.getElementById('nxWheelResult').textContent = `Сегодня выпало: ${nxArcadeState.wheelPrize}${nxArcadeState.wheelPoints ? ` · +${nxArcadeState.wheelPoints} очков` : ''}`;
  nxRenderTasks();
}
function nxAnswerQuiz(index, correct) {
  if (nxArcadeState.quizDone) return;
  nxArcadeState.quizDone = true; nxArcadeState.quizCorrect = index === correct; nxArcadeSave(); if (index === correct) nxAwardArcadePoints(10, 'daily_quiz');
  document.querySelectorAll('#nxQuizOptions button').forEach(b => b.disabled = true);
  const result = document.getElementById('nxQuizResult');
  if (result) { const answers = NX_ARCADE_QUIZ[(Math.floor(new Date(nxArcadeDateKey).getTime()/86400000) % NX_ARCADE_QUIZ.length + NX_ARCADE_QUIZ.length) % NX_ARCADE_QUIZ.length].a; result.textContent = index === correct ? 'Правильно! Отличная работа.' : 'Неверно. Правильный ответ: ' + answers[correct]; }
}
function nxRenderWordBoard() {
  const board = document.getElementById('nxWordBoard');
  if (!board) return;
  let history = nxArcadeState.wordHistory || [];
  if (history.length && typeof history[0] === 'string') { nxArcadeState.wordHistory = []; nxArcadeState.wordTries = 0; nxArcadeState.wordDone = false; history = []; nxArcadeSave(); }
  board.innerHTML = '';
  for (let row=0; row<6; row++) {
    const guess = history[row] ? history[row].guess : '';
    const marks = history[row] ? history[row].marks : [];
    for (let col=0; col<5; col++) {
      const tile = document.createElement('span');
      tile.className = 'nx-word-tile' + (marks[col] ? ` is-${marks[col]}` : (guess[col] ? ' is-filled' : ''));
      tile.textContent = guess[col] || '';
      board.appendChild(tile);
    }
  }
}
function nxFilterWordInput(input) {
  if (!input) return;
  const clean = String(input.value || '').toLocaleUpperCase('ru-RU').replace(/[^А-ЯЁ]/g, '').slice(0, 5);
  if (input.value !== clean) input.value = clean;
}
function nxWordKeydown(event) {
  if (!event || event.ctrlKey || event.metaKey || event.altKey) return;
  const allowed = ['Backspace','Delete','ArrowLeft','ArrowRight','Home','End','Tab','Enter'];
  if (allowed.includes(event.key)) {
    if (event.key === 'Enter') { event.preventDefault(); nxSubmitWord(); }
    return;
  }
  if (!/^[а-яёА-ЯЁ]$/.test(event.key)) event.preventDefault();
}
function nxSubmitWord() {
  if (nxArcadeState.wordDone) return;
  const input = document.getElementById('nxWordInput');
  nxFilterWordInput(input);
  const guess = (input && input.value || '').trim().toLocaleUpperCase('ru-RU');
  if (!/^[А-ЯЁ]{5}$/.test(guess)) { showToast('Введи ровно 5 русских букв', 'error'); return; }
  if (!NX_WORD_ALLOWED.has(guess)) { showToast('Такого слова нет в словаре. Введи существующее слово.', 'error'); if (input) input.focus(); return; }
  const day = Math.floor(new Date(nxArcadeDateKey).getTime()/86400000);
  const answer = NX_ARCADE_WORDS[((day % NX_ARCADE_WORDS.length)+NX_ARCADE_WORDS.length)%NX_ARCADE_WORDS.length];
  nxArcadeState.wordTries = (nxArcadeState.wordTries || 0) + 1;
  nxArcadeState.wordHistory = nxArcadeState.wordHistory || [];
  const marks = [...guess].map((ch,i) => ch === answer[i] ? 'correct' : answer.includes(ch) ? 'present' : 'absent');
  nxArcadeState.wordHistory.push({guess,marks});
  const won = guess === answer;
  if (won || nxArcadeState.wordTries >= 6) {
    nxArcadeState.wordDone = true; nxArcadeState.wordWon = won;
    if (won) nxAwardArcadePoints(20, 'word_game');
  }
  nxRenderWordBoard();
  if (input) { input.value = ''; input.disabled = !!nxArcadeState.wordDone; }
  const btn = document.querySelector('.nx-word-row button'); if (btn) btn.disabled = !!nxArcadeState.wordDone;
  const left = document.getElementById('nxWordAttempts'); if (left) left.textContent = String(Math.max(0,6-nxArcadeState.wordTries));
  const result = document.getElementById('nxWordHistory');
  if (result) result.textContent = won ? '🎉 Верно! Ты нашёл слово дня и получил 20 очков.' : (nxArcadeState.wordDone ? `Попытки закончились. Загаданное слово: ${answer}.` : 'Подсказки отмечены на поле. Попробуй ещё раз!');
  nxArcadeSave();
}

let nxReactionTimer = null, nxReactionStarted = 0, nxReactionPhase = 'idle';
function nxReactionAction() {
  const arena = document.getElementById('nxReactionArena');
  const label = document.getElementById('nxReactionLabel');
  const sub = document.getElementById('nxReactionSubLabel');
  const result = document.getElementById('nxReactionResult');
  if (!arena || nxArcadeState.reactionDone) return;
  if (nxReactionPhase === 'idle') {
    nxArcadeState.reactionAttempts = (nxArcadeState.reactionAttempts || 0) + 1;
    nxArcadeSave(); nxReactionPhase = 'waiting';
    arena.className = 'nx-reaction-arena is-waiting';
    if (label) label.textContent = 'ЖДИ ЗЕЛЁНЫЙ СИГНАЛ';
    if (sub) sub.textContent = 'Не нажимай, пока поле красное';
    if (result) result.textContent = `Попытка ${nxArcadeState.reactionAttempts} из 3`;
    nxReactionTimer = setTimeout(() => {
      nxReactionPhase = 'ready'; nxReactionStarted = performance.now();
      arena.className = 'nx-reaction-arena is-ready';
      if (label) label.textContent = 'ЖМИ СЕЙЧАС!';
      if (sub) sub.textContent = 'Зелёный сигнал — нажимай';
    }, 1500 + Math.random()*3000);
  } else if (nxReactionPhase === 'waiting') {
    clearTimeout(nxReactionTimer); nxReactionPhase = 'idle'; arena.className = 'nx-reaction-arena is-idle';
    if (label) label.textContent = 'ФАЛЬСТАРТ';
    if (sub) sub.textContent = 'Нажми, чтобы попробовать снова';
    if ((nxArcadeState.reactionAttempts || 0) >= 3) {
      nxArcadeState.reactionDone = true; arena.disabled = true; arena.className = 'nx-reaction-arena is-done';
      if (label) label.textContent = 'ПОПЫТКИ ЗАКОНЧИЛИСЬ';
      if (result) result.textContent = 'Три фальстарта. Новое испытание будет доступно завтра.';
    } else if (result) result.textContent = `Фальстарт! Осталось попыток: ${3-nxArcadeState.reactionAttempts}.`;
    nxArcadeSave();
  } else if (nxReactionPhase === 'ready') {
    const ms = Math.max(1, Math.round(performance.now()-nxReactionStarted));
    const points = 10;
    nxAwardArcadePoints(points, 'reaction', ms); nxReactionPhase = 'done'; nxArcadeState.reactionDone = true;
    nxArcadeSave(); arena.disabled = true; arena.className = 'nx-reaction-arena is-done';
    if (label) label.textContent = `${ms} МС`;
    if (sub) sub.textContent = 'Отличная реакция!';
    if (result) result.textContent = `Результат: ${ms} мс · начислено ${points} очков. Локальное измерение не является античит-рекордом.`;
  }
}
function nxSpinWheel() {
  if (nxArcadeState.wheelDone) return;
  const btn=document.getElementById('nxWheelBtn'); const disc=document.getElementById('nxWheelDisc');
  if (btn) { btn.disabled=true; btn.textContent='Колесо вращается…'; }
  const random = new Uint32Array(1);
  const index = (window.crypto && crypto.getRandomValues) ? (crypto.getRandomValues(random), random[0] % NX_ARCADE_PRIZES.length) : Math.floor(Math.random()*NX_ARCADE_PRIZES.length);
  const prize=NX_ARCADE_PRIZES[index];
  // Сектор index изначально центрирован на index*45°. Поворачиваем его точно под верхний указатель.
  const target=360*7 - index*45;
  if (disc) { disc.style.setProperty('--wheel-rotation', `${target}deg`); disc.classList.remove('is-spinning'); void disc.offsetWidth; disc.classList.add('is-spinning'); }
  setTimeout(()=>{
    if(disc) { disc.style.transform = `rotate(${target}deg)`; disc.classList.remove('is-spinning'); }
    nxArcadeState.wheelDone=true; nxArcadeState.wheelPrize=prize.name; nxArcadeState.wheelPoints=prize.points; nxArcadeSave();
    nxAwardArcadePoints(prize.points, 'daily_wheel');
    const result=document.getElementById('nxWheelResult');
    if(result) result.textContent=`Выпало: ${prize.name} · +${prize.points} очков аркады!`;
    if(btn) btn.textContent='Результат получен';
  },5000);
}

window.nxSubmitWord = nxSubmitWord;
window.nxReactionAction = nxReactionAction;
window.nxSpinWheel = nxSpinWheel;
document.addEventListener('DOMContentLoaded', () => { nxInitArcade(); const input=document.getElementById('nxWordInput'); if(input){input.addEventListener('keydown',e=>{if(e.key==='Enter')nxSubmitWord();});input.addEventListener('input',()=>{input.value=input.value.toLocaleUpperCase('ru-RU').replace(/[^А-ЯЁ]/g,'').slice(0,5);});} });

// ============================================================================
// === NEXORA: CASES, POINTS SHOP AND PROFILE COSMETICS =======================
// Награды фиксированные и полностью показаны до получения. Без случайных шансов.
// Баланс хранится в users/{uid}.arcadeBalance, инвентарь — в users/{uid}.cosmeticsInventory.
// ============================================================================
const NX_COSMETICS = {
  frame_cyan:{id:'frame_cyan',name:'Кибер-контур',type:'frame',slot:'frame',price:300,rub:29,icon:'▣',rarity:'Обычный',description:'Холодное голубое свечение аватара',className:'cyan'},
  frame_violet:{id:'frame_violet',name:'Аметист',type:'frame',slot:'frame',price:650,rub:59,icon:'◇',rarity:'Редкий',description:'Фиолетовый энергетический контур',className:'violet'},
  frame_gold:{id:'frame_gold',name:'Золотой пиксель',type:'frame',slot:'frame',price:1400,rub:119,icon:'✧',rarity:'Эпический',description:'Золотая рамка коллекционера',className:'gold'},
  frame_glitch:{id:'frame_glitch',name:'Глитч',type:'frame',slot:'frame',price:1100,rub:99,icon:'▧',rarity:'Эпический',description:'Рамка с цифровым эффектом',className:'glitch'},
  frame_ember:{id:'frame_ember',name:'Искра',type:'frame',slot:'frame',price:500,rub:49,icon:'♨',rarity:'Редкий',description:'Тёплый огненный контур',className:'ember'},
  badge_star:{id:'badge_star',name:'Звезда Nexora',type:'badge',slot:'badge',price:250,rub:29,icon:'✦',rarity:'Обычный',description:'Значок рядом с именем',className:'star'},
  badge_crown:{id:'badge_crown',name:'Корона',type:'badge',slot:'badge',price:900,rub:89,icon:'♛',rarity:'Эпический',description:'Королевский знак профиля',className:'crown'},
  badge_pixel:{id:'badge_pixel',name:'Пиксельный кот',type:'badge',slot:'badge',price:550,rub:49,icon:'🐱',rarity:'Редкий',description:'Пиксельный талисман Nexora',className:'pixel'},
  badge_gamepad:{id:'badge_gamepad',name:'Геймпад',type:'badge',slot:'badge',price:350,rub:35,icon:'🎮',rarity:'Обычный',description:'Для любителей игр',className:'gamepad'},
  badge_dragon:{id:'badge_dragon',name:'Дракон',type:'badge',slot:'badge',price:1250,rub:109,icon:'🐉',rarity:'Эпический',description:'Редкий фантастический символ',className:'dragon'},
  badge_planet:{id:'badge_planet',name:'Орбита',type:'badge',slot:'badge',price:450,rub:39,icon:'🪐',rarity:'Редкий',description:'Космический значок',className:'planet'},
  badge_music:{id:'badge_music',name:'Ритм',type:'badge',slot:'badge',price:300,rub:29,icon:'🎧',rarity:'Обычный',description:'Музыкальная тема',className:'music'},
  badge_shield:{id:'badge_shield',name:'Страж',type:'badge',slot:'badge',price:700,rub:69,icon:'🛡️',rarity:'Редкий',description:'Знак защитника',className:'shield'},
  theme_aurora:{id:'theme_aurora',name:'Северное сияние',type:'theme',slot:'theme',price:850,rub:79,icon:'🌌',rarity:'Редкий',description:'Холодный переливающийся фон профиля',className:'aurora'},
  theme_midnight:{id:'theme_midnight',name:'Полночь',type:'theme',slot:'theme',price:400,rub:39,icon:'☾',rarity:'Обычный',description:'Глубокий ночной оттенок',className:'midnight'},
  theme_arcade:{id:'theme_arcade',name:'Аркадный зал',type:'theme',slot:'theme',price:950,rub:89,icon:'🕹️',rarity:'Эпический',description:'Ретро-игровой фон',className:'arcade'},
  theme_forest:{id:'theme_forest',name:'Киберлес',type:'theme',slot:'theme',price:600,rub:59,icon:'🌲',rarity:'Редкий',description:'Тёмный зелёный фон',className:'forest'},
  theme_sunset:{id:'theme_sunset',name:'Закат',type:'theme',slot:'theme',price:650,rub:59,icon:'🌅',rarity:'Редкий',description:'Тёплый градиент профиля',className:'sunset'},
  badge_code:{id:'badge_code',name:'Исходный код',type:'badge',slot:'badge',price:500,rub:49,icon:'⌘',rarity:'Редкий',description:'Для тех, кто создаёт технологии',className:'code'},
  badge_comet:{id:'badge_comet',name:'Комета',type:'badge',slot:'badge',price:800,rub:79,icon:'☄️',rarity:'Эпический',description:'Космический след',className:'comet'},
  frame_legendary:{id:'frame_legendary',name:'Предел реальности',type:'frame',slot:'frame',price:2600,rub:199,icon:'✺',rarity:'Легендарный',description:'Легендарная анимированная рамка профиля',className:'legendary'},
  badge_phoenix:{id:'badge_phoenix',name:'Феникс',type:'badge',slot:'badge',price:2400,rub:189,icon:'🔥',rarity:'Легендарный',description:'Знак легендарной коллекции',className:'phoenix'},
  theme_cosmos:{id:'theme_cosmos',name:'Космический разлом',type:'theme',slot:'theme',price:2800,rub:219,icon:'🌠',rarity:'Легендарный',description:'Глубокая космическая тема профиля',className:'cosmos'},
  badge_nexora:{id:'badge_nexora',name:'Символ Nexora',type:'badge',slot:'badge',price:3200,rub:249,icon:'💠',rarity:'Легендарный',description:'Особый символ сообщества Nexora',className:'nexora'},
  badge_controller:{id:'badge_controller',name:'Контроллер',type:'badge',slot:'badge',price:220, rub:25,icon:'🕹️',rarity:'Обычный',description:'Значок для любителей игровых приставок',className:'controller'}
};
const NX_CASES = [
  {id:'starter',name:'Пиксельный старт',price:180,priceRub:119,tag:'Начальная коллекция',description:'Знакомство с коллекцией Nexora: от простых значков до редких находок.',items:['frame_cyan','badge_star','badge_gamepad','frame_violet','badge_crown','frame_legendary']},
  {id:'neon',name:'Неоновый импульс',price:420,priceRub:169,tag:'Игровая эстетика',description:'Неоновые рамки, космос и цифровые символы всех уровней редкости.',items:['badge_music','badge_pixel','badge_planet','frame_glitch','badge_comet','badge_phoenix']},
  {id:'legend',name:'Легенды аркады',price:720,priceRub:229,tag:'Коллекция игр',description:'Аркадные украшения, фантастические символы и легендарные предметы.',items:['badge_controller','frame_ember','badge_dragon','theme_arcade','badge_shield','theme_cosmos']},
  {id:'royal',name:'Nexora Premium',price:1100,priceRub:299,tag:'Большая коллекция',description:'Премиальная подборка с предметами всех редкостей.',items:['theme_midnight','theme_forest','frame_gold','theme_sunset','badge_code','badge_nexora']}
];
const NX_DA_URL = 'https://www.donationalerts.com/r/d1scoragen';
const NX_ADMIN_UIDS = ['GmkW2KoNIIT10xfwTWhibU28d5j2'];
function nxEconomyUser(){ return (typeof auth!=='undefined'&&auth)?auth.currentUser:null; }
function nxEconomyBalance(){ return Math.max(0,Number(currentUserProfile&&currentUserProfile.arcadeBalance||0)); }
function nxOwnedCosmetics(){ return Array.isArray(currentUserProfile&&currentUserProfile.cosmeticsInventory)?currentUserProfile.cosmeticsInventory:[]; }
function nxIsEconomyAdmin(){const u=nxEconomyUser();return !!(u&&NX_ADMIN_UIDS.includes(u.uid));}
function nxCosmeticCard(item, owned, actionHtml){
  return `<article class="nx-cosmetic-card nx-rarity-${item.rarity.toLowerCase()}"><div class="nx-cosmetic-preview nx-preview-${item.slot} nx-item-${item.className||'default'}"><i></i><span>${item.icon}</span><b>${item.rarity==='Легендарный'?'★':item.rarity==='Эпический'?'◆':item.rarity==='Редкий'?'◇':'•'}</b></div><div class="nx-cosmetic-info"><div class="nx-cosmetic-name">${item.name}</div><div class="nx-cosmetic-rarity">${item.rarity}</div><p>${item.description}</p></div>${actionHtml||''}</article>`;
}
function nxRenderEconomyPage(){
  const user=nxEconomyUser(),balance=nxEconomyBalance(),owned=nxOwnedCosmetics();
  ['nxCasesBalance','nxShopBalance'].forEach(id=>{const el=document.getElementById(id);if(el)el.textContent=balance.toLocaleString('ru-RU');});
  const casesGrid=document.getElementById('nxCasesGrid');
  if(casesGrid){
    if(!user) casesGrid.innerHTML='<div class="nx-economy-empty">Войди в аккаунт, чтобы открывать кейсы и собирать украшения.</div>';
    else casesGrid.innerHTML=NX_CASES.map(c=>{
      const remaining=c.items.filter(id=>!owned.includes(id));
      const preview=c.items.map(id=>NX_COSMETICS[id]).filter(Boolean);
      const disabled=!remaining.length;
      return `<article class="nx-case-card nx-case-card-${c.id}"><div class="nx-case-art nx-case-art-${c.id}"><div class="nx-case-art-glow"></div><div class="nx-case-art-lid"></div><div class="nx-case-art-box"><span>N</span><i></i></div><div class="nx-case-art-sparks">✦　✧　✦</div></div><div class="nx-case-card-content"><span class="nx-case-tag">${c.tag}</span><h3>${c.name}</h3><p>${c.description}</p><div class="nx-case-contents">${preview.map(x=>`<span title="${x.name}" class="${owned.includes(x.id)?'is-owned':''}">${x.icon}</span>`).join('')}<small>${remaining.length} доступно из ${c.items.length}</small></div><div class="nx-case-buttons nx-case-buttons-stack"><button class="nx-cosmetic-action nx-points-action" type="button" ${disabled||balance<c.price?'disabled':''} onclick="nxOpenCaseWithPoints('${c.id}')">${disabled?'Все предметы собраны':`Открыть за ✦ ${c.price}`}</button><div class="nx-case-earned-only">Случайный предмет · только за игровые очки</div></div><button class="nx-case-details-link" type="button" onclick="nxShowCaseContents('${c.id}')">Содержимое и шансы</button></div></article>`;
    }).join('');
  }
  const shop=document.getElementById('nxShopGrid');
  if(shop){
    if(!user) shop.innerHTML='<div class="nx-economy-empty">Войди в аккаунт, чтобы покупать украшения.</div>';
    else shop.innerHTML=Object.values(NX_COSMETICS).map(item=>{
      const has=owned.includes(item.id),equipped=currentUserProfile&&currentUserProfile.equippedCosmetics&&currentUserProfile.equippedCosmetics[item.slot]===item.id;
      const actions=has?`<button class="nx-cosmetic-action" disabled>${equipped?'Надето':'Уже есть'}</button>`:`<div class="nx-shop-actions"><button class="nx-cosmetic-action nx-points-action" ${balance<item.price?'disabled':''} onclick="nxBuyCosmeticWithPoints('${item.id}')">Купить за ✦ ${item.price}</button><button class="nx-cosmetic-action nx-money-action" onclick="nxCreatePaidOrder('cosmetic','${item.id}')">Купить за ${item.rub} ₽</button></div>`;
      return nxCosmeticCard(item,has,actions);
    }).join('');
  }
  const admin=document.getElementById('nxEconomyAdmin');if(admin)admin.hidden=!nxIsEconomyAdmin();
  if(nxIsEconomyAdmin()) nxLoadEconomyAdmin();
  nxRenderOrderHistory();
}
function nxRandomFrom(list){
  if(!Array.isArray(list)||!list.length)return null;
  const bytes=new Uint32Array(1);if(window.crypto&&window.crypto.getRandomValues){window.crypto.getRandomValues(bytes);return list[bytes[0]%list.length];}
  return list[Math.floor(Math.random()*list.length)];
}
function nxShowCaseContents(caseId){
  const c=NX_CASES.find(x=>x.id===caseId);if(!c)return;
  const owned=nxOwnedCosmetics(),available=c.items.filter(id=>!owned.includes(id));
  const rows=c.items.map(id=>{const x=NX_COSMETICS[id];return x?`${owned.includes(id)?'✓ Уже собрано':'• Доступно'} ${x.name} — ${x.rarity}`:'';}).filter(Boolean).join('\n');
  window.alert(`${c.name}\n\nЗа одно открытие выпадает ровно ОДИН предмет.\nШанс каждого доступного предмета одинаковый (${available.length?Math.round(100/available.length):0}%).\n\n${rows}`);
}
function nxCaseRouletteCard(id, winner){const x=NX_COSMETICS[id];return x?`<div class="nx-roulette-item nx-rarity-${x.rarity.toLowerCase()} ${winner?'is-target':''}"><span>${x.icon}</span><b>${x.name}</b><small>${x.rarity}</small></div>`:'';}
function nxAnimateCaseDrop(pack,winnerId){
  return new Promise(resolve=>{
    const modal=document.getElementById('nxCaseRevealModal'),title=document.getElementById('nxCaseRevealTitle'),desc=document.getElementById('nxCaseRevealText'),visual=document.getElementById('nxCaseVisual'),track=document.getElementById('nxCaseRouletteTrack'),viewport=document.querySelector('.nx-case-roulette-viewport'),reward=document.getElementById('nxCaseRevealItems');
    if(!modal||!track||!viewport){resolve();return;}
    const ids=pack.items.filter(id=>NX_COSMETICS[id]);if(!ids.length){resolve();return;}const sequence=[];const targetIndex=31;
    for(let i=0;i<42;i++)sequence.push(i===targetIndex?winnerId:nxRandomFrom(ids));
    track.innerHTML=sequence.map((id,i)=>nxCaseRouletteCard(id,false)).join('');
    track.style.transition='none';track.style.transform='translateX(0px)';
    if(title)title.textContent=pack.name;
    if(desc)desc.textContent='Кейс открывается… лента остановится на одном предмете.';
    if(reward)reward.innerHTML='';
    modal.classList.add('is-open');modal.setAttribute('aria-hidden','false');
    if(visual){visual.classList.remove('is-opening');void visual.offsetWidth;visual.classList.add('is-opening');}
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const card=track.querySelectorAll('.nx-roulette-item')[targetIndex];
      const cardCenter=card.offsetLeft-track.offsetLeft+card.offsetWidth/2;
      const x=viewport.clientWidth/2-cardCenter;
      track.style.transition='transform 5.4s cubic-bezier(.08,.72,.12,1)';track.style.transform=`translateX(${x}px)`;
      window.setTimeout(()=>{
        card.classList.add('is-target');
        const item=NX_COSMETICS[winnerId];
        if(desc)desc.textContent='Выпал один предмет!';
        if(reward)reward.innerHTML=item?`<div class="nx-case-reward nx-case-reward-winner"><span>${item.icon}</span><b>${item.name}</b><small>${item.rarity}</small></div>`:'';
        if(title)title.textContent='Поздравляем!';
        resolve();
      },5600);
    }));
  });
}
function nxShowCaseReveal(pack){
  if(!pack||!Array.isArray(pack.items)||!pack.items.length)return;
  const itemId=nxRandomFrom(pack.items.filter(id=>NX_COSMETICS[id]));if(!itemId)return;
  nxAnimateCaseDrop(pack,itemId);
}
function nxCloseCaseReveal(){const modal=document.getElementById('nxCaseRevealModal');if(modal){modal.classList.remove('is-open');modal.setAttribute('aria-hidden','true');}}
async function nxBuyItemWithPoints(itemId,price){
  const user=nxEconomyUser(),item=NX_COSMETICS[itemId];if(!user||!item)return;
  if(nxOwnedCosmetics().includes(itemId)){showToast('Этот предмет уже есть в инвентаре','error');return;}
  if(nxEconomyBalance()<price){showToast('Недостаточно очков','error');return;}
  const ref=db.collection('users').doc(user.uid);
  try{
    await db.runTransaction(async tx=>{
      const snap=await tx.get(ref);if(!snap.exists)throw new Error('Профиль не найден.');
      const data=snap.data(),balance=Math.max(0,Number(data.arcadeBalance)||0),inventory=Array.isArray(data.cosmeticsInventory)?data.cosmeticsInventory:[];
      if(inventory.includes(itemId))throw new Error('Этот предмет уже есть в инвентаре.');
      if(balance<price)throw new Error('Недостаточно очков.');
      tx.update(ref,{arcadeBalance:balance-price,cosmeticsInventory:[...inventory,itemId]});
    });
    const fresh=await ref.get();currentUserProfile={...currentUserProfile,...fresh.data()};
    nxRenderEconomyPage();if(currentProfileIsMe&&currentProfileTab==='inventory')nxRenderProfileInventory(document.getElementById('modalUserMessages'));
    showToast(`Получено: ${item.name}`);
  }catch(e){console.error('[Nexora] points purchase:',e);showToast(e.message||'Покупка не удалась','error');}
}
async function nxBuyCosmeticWithPoints(itemId){const item=NX_COSMETICS[itemId];if(!item)return;return nxBuyItemWithPoints(itemId,item.price);}
async function nxOpenCaseWithPoints(caseId){
  const user=nxEconomyUser(),pack=NX_CASES.find(x=>x.id===caseId);if(!user||!pack||nxCaseOpeningBusy)return;
  const available=pack.items.filter(id=>!nxOwnedCosmetics().includes(id));
  if(!available.length){showToast('В этом кейсе уже собраны все предметы','error');return;}
  if(nxEconomyBalance()<pack.price){showToast('Недостаточно очков','error');return;}
  const winnerId=nxRandomFrom(available);if(!winnerId)return;
  nxCaseOpeningBusy=true;
  await nxAnimateCaseDrop(pack,winnerId);
  try{
    const ref=db.collection('users').doc(user.uid);
    await db.runTransaction(async tx=>{
      const snap=await tx.get(ref);if(!snap.exists)throw new Error('Профиль не найден.');
      const data=snap.data(),balance=Math.max(0,Number(data.arcadeBalance)||0),inventory=Array.isArray(data.cosmeticsInventory)?data.cosmeticsInventory:[];
      if(balance<pack.price)throw new Error('Недостаточно очков.');
      if(inventory.includes(winnerId))throw new Error('Этот предмет уже выпал в другой покупке. Попробуй открыть кейс ещё раз.');
      tx.update(ref,{arcadeBalance:balance-pack.price,cosmeticsInventory:[...inventory,winnerId]});
    });
    const fresh=await ref.get();currentUserProfile={...currentUserProfile,...fresh.data()};
    const desc=document.getElementById('nxCaseRevealText');if(desc)desc.textContent='Предмет добавлен в инвентарь профиля.';
    nxRenderEconomyPage();showToast(`Из кейса выпало: ${NX_COSMETICS[winnerId].name}`);
  }catch(e){console.error('[Nexora] open points case:',e);const desc=document.getElementById('nxCaseRevealText');if(desc)desc.textContent=e.message||'Не удалось сохранить предмет. Обнови страницу и проверь баланс.';showToast(e.message||'Не удалось открыть кейс','error');}
  finally{nxCaseOpeningBusy=false;}
}
async function nxEquipCosmetic(itemId){
  const user=nxEconomyUser(),item=NX_COSMETICS[itemId];
  if(!user||!item||!nxOwnedCosmetics().includes(itemId))return;
  try{
    const next={...(currentUserProfile.equippedCosmetics||{}),[item.slot]:itemId};
    await db.collection('users').doc(user.uid).update({equippedCosmetics:next});
    currentUserProfile.equippedCosmetics=next;nxRenderEconomyPage();nxApplyEquippedCosmetics(currentUserProfile);showToast('Украшение надето на профиль');
  }catch(e){showToast(e.message||'Не удалось надеть предмет','error');}
}
async function nxUnequipCosmetic(slot){
  const user=nxEconomyUser();if(!user||!['frame','badge','theme'].includes(slot))return;
  try{
    const next={...(currentUserProfile.equippedCosmetics||{})};delete next[slot];
    await db.collection('users').doc(user.uid).update({equippedCosmetics:next});
    currentUserProfile.equippedCosmetics=next;nxRenderEconomyPage();nxApplyEquippedCosmetics(currentUserProfile);showToast('Украшение снято');
  }catch(e){showToast(e.message||'Не удалось снять украшение','error');}
}
function nxMakePaymentCode(){
  const bytes=new Uint8Array(6);
  if(window.crypto&&window.crypto.getRandomValues)window.crypto.getRandomValues(bytes);
  else for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);
  return 'NX-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
}
async function nxCreatePaidOrder(kind,id){
  const user=nxEconomyUser();
  if(!user){showToast('Войди в аккаунт, чтобы оформить заказ','error');return;}
  try{
    let product=null,grantItemIds=[];
    if(kind==='case'){
      throw new Error('Случайные кейсы доступны только за игровые очки. За реальные деньги можно купить конкретное украшение из магазина.');
    }else if(kind==='cosmetic'){
      product=NX_COSMETICS[id];
      if(!product)throw new Error('Предмет не найден.');
      if(nxOwnedCosmetics().includes(id))throw new Error('Этот предмет уже есть в инвентаре.');
      grantItemIds=[id];
    }else throw new Error('Неизвестный тип заказа.');

    // Не даём одному аккаунту накопить несколько одновременно ожидающих оплату заказов.
    const existingOrders=await db.collection('economyOrders').where('userId','==',user.uid).get();
    if(existingOrders.docs.some(doc=>doc.data().status==='pending'))throw new Error('У тебя уже есть заказ, ожидающий проверки. Дождись его обработки.');

    // Заказ создаётся напрямую в Firestore, как заявка на подписку.
    // Фактическая выдача произойдёт только после ручного подтверждения администратором.
    const orderRef=db.collection('economyOrders').doc();
    const paymentCode=nxMakePaymentCode();
    const amount=kind==='case'?product.priceRub:product.rub;
    await orderRef.set({
      userId:user.uid,
      kind,
      productId:id,
      productName:product.name,
      amount,
      paymentCode,
      status:'pending',
      grantItemIds,
      provider:'DonationAlerts',
      createdAt:firebase.firestore.FieldValue.serverTimestamp(),
      paymentVerifiedAt:null,
      reviewedBy:null
    });
    const msg=`Заказ ${orderRef.id}\nКод для комментария к переводу: ${paymentCode}\nСумма: ${amount} ₽\n\nПереведи точную сумму через DonationAlerts и обязательно укажи код в комментарии к переводу. После этого вернись в Nexora и дождись ручного подтверждения администратором.`;
    window.alert(msg);
    await nxRenderOrderHistory();
    window.location.assign(NX_DA_URL);
  }catch(e){
    console.error('[Nexora] create paid order:',e);
    showToast(e.message||'Не удалось создать заказ','error');
  }
}
let nxMyEconomyOrdersCache=[];
async function nxRevealPaidCase(orderId){
  const o=nxMyEconomyOrdersCache.find(x=>x.id===orderId);
  if(!o||o.status!=='fulfilled'||o.kind!=='case')return;
  const pack=NX_CASES.find(x=>x.id===o.productId);
  if(pack&&Array.isArray(o.grantedItemIds)&&o.grantedItemIds.length===1)nxShowCaseReveal({...pack,items:o.grantedItemIds});
}
async function nxRenderOrderHistory(){
  const el=document.getElementById('nxEconomyOrders');
  if(!el)return;
  const user=nxEconomyUser();
  if(!user){el.innerHTML='<p class="nx-economy-empty">Войди в аккаунт, чтобы увидеть свои заказы.</p>';return;}
  try{
    const snap=await db.collection('economyOrders').where('userId','==',user.uid).get();
    const rows=snap.docs.map(d=>({id:d.id,...d.data()}));
    rows.sort((a,b)=>((b.createdAt&&b.createdAt.toMillis)?b.createdAt.toMillis():0)-((a.createdAt&&a.createdAt.toMillis)?a.createdAt.toMillis():0));
    nxMyEconomyOrdersCache=rows;
    el.innerHTML=rows.length?rows.map(o=>`<div class="nx-order-row"><div><b>${escapeHtml(o.productName||o.productId||'Заказ')}</b><small>${escapeHtml(o.paymentCode||'')} · ${Number(o.amount)||0} ₽</small></div><div class="nx-order-row-actions"><span class="nx-order-status status-${escapeHtml(o.status||'pending')}">${({pending:'Ожидает проверки',fulfilled:'Выдано',rejected:'Отклонено',cancelled:'Отменён'})[o.status]||'Неизвестный статус'}</span>${o.status==='fulfilled'&&o.kind==='case'?`<button type="button" class="nx-cosmetic-action" onclick="nxRevealPaidCase('${o.id}')">Показать награды</button>`:''}${o.status==='pending'?`<button type="button" class="nx-cosmetic-action" onclick="nxCancelPaidOrder('${o.id}')">Отменить</button>`:''}</div></div>`).join(''):'<p class="nx-economy-empty">Платных заказов пока нет.</p>';
  }catch(e){
    console.error('[Nexora] order history:',e);
    el.innerHTML='<p class="nx-economy-empty">История заказов временно недоступна.</p>';
  }
}
async function nxCancelPaidOrder(orderId){
  const user=nxEconomyUser(),o=nxMyEconomyOrdersCache.find(x=>x.id===orderId);
  if(!user||!o||o.status!=='pending'||o.userId!==user.uid)return;
  if(!confirm('Отменить заказ? Если ты уже отправил деньги, не отменяй его — дождись проверки администратором.'))return;
  try{
    await db.collection('economyOrders').doc(orderId).update({status:'cancelled',cancelledAt:firebase.firestore.FieldValue.serverTimestamp()});
    showToast('Заказ отменён');
    await nxRenderOrderHistory();
  }catch(e){showToast(e.message||'Не удалось отменить заказ','error');}
}
let nxAdminEconomyTarget = null;
function nxAdminClearEconomyTarget(){nxAdminEconomyTarget=null;const result=document.getElementById('nxAdminUserResult');if(result)result.textContent='Выбери пользователя через кнопку «Найти».';}
async function nxAdminFindEconomyUser(){
  if(!nxIsEconomyAdmin())return;
  const input=document.getElementById('nxAdminUserLookup');
  const result=document.getElementById('nxAdminUserResult');
  const raw=(input&&input.value||'').trim();
  if(!raw){showToast('Введи точный @username или UID пользователя','error');return;}
  if(result)result.textContent='Поиск пользователя…';
  try{
    let snap=null;
    if(raw.length>20&&!raw.startsWith('@')){const doc=await db.collection('users').doc(raw).get();if(doc.exists)snap={docs:[doc]};}
    if(!snap){
      const name=raw.replace(/^@/,'');
      snap=await db.collection('users').where('username','==',name).limit(2).get();
      if(!snap.size)snap=await db.collection('users').where('username','==','@'+name).limit(2).get();
    }
    if(!snap||!snap.docs.length){nxAdminEconomyTarget=null;if(result)result.innerHTML='<span class="nx-admin-error">Пользователь не найден. Проверь точность username или используй UID.</span>';return;}
    if(snap.docs.length>1){nxAdminEconomyTarget=null;if(result)result.innerHTML='<span class="nx-admin-error">Найдено несколько профилей. Для точного выбора используй UID.</span>';return;}
    const d=snap.docs[0],data=d.data();nxAdminEconomyTarget={uid:d.id,username:data.username||'Без username',balance:Math.max(0,Number(data.arcadeBalance)||0)};
    if(result)result.innerHTML=`<div class="nx-admin-user-found"><b>${escapeHtml(nxAdminEconomyTarget.username)}</b><span>UID: ${escapeHtml(d.id)}</span><strong>Баланс: ${nxAdminEconomyTarget.balance.toLocaleString('ru-RU')} ✦</strong></div>`;
  }catch(e){console.error('[Nexora] admin user lookup:',e);if(result)result.textContent='Ошибка поиска. Проверь права чтения users в Firestore Rules.';}
}
async function nxAdminChangeEconomyBalance(direction){
  if(!nxIsEconomyAdmin()||!nxAdminEconomyTarget||!['add','subtract'].includes(direction))return;
  const amountEl=document.getElementById('nxAdminPointsAmount'),reasonEl=document.getElementById('nxAdminPointsReason');
  const amount=Number(amountEl&&amountEl.value),reason=(reasonEl&&reasonEl.value||'').trim();
  if(!Number.isSafeInteger(amount)||amount<1||amount>1000000){showToast('Укажи целое число от 1 до 1 000 000','error');return;}
  if(reason.length<3||reason.length>160){showToast('Добавь причину (от 3 до 160 символов)','error');return;}
  const target={...nxAdminEconomyTarget};
  if(!confirm(`${direction==='add'?'Начислить':'Списать'} ${amount.toLocaleString('ru-RU')} очков пользователю ${target.username}?`))return;
  const userRef=db.collection('users').doc(target.uid),ledgerRef=db.collection('economyLedger').doc();
  try{
    await db.runTransaction(async tx=>{
      const snap=await tx.get(userRef);if(!snap.exists)throw new Error('Профиль пользователя больше не существует.');
      const balance=Math.max(0,Number(snap.data().arcadeBalance)||0);
      if(direction==='subtract'&&balance<amount)throw new Error('У пользователя недостаточно очков.');
      const next=direction==='add'?balance+amount:balance-amount;
      if(!Number.isSafeInteger(next)||next<0)throw new Error('Некорректный итоговый баланс.');
      tx.update(userRef,{arcadeBalance:next});
      tx.set(ledgerRef,{type:'admin_balance_adjustment',targetUserId:target.uid,targetUsername:target.username,adminUid:nxEconomyUser().uid,direction,amount,balanceBefore:balance,balanceAfter:next,reason,createdAt:firebase.firestore.FieldValue.serverTimestamp()});
    });
    nxAdminEconomyTarget.balance+=direction==='add'?amount:-amount;
    const result=document.getElementById('nxAdminUserResult');
    if(result)result.innerHTML=`<div class="nx-admin-user-found"><b>${escapeHtml(target.username)}</b><span>UID: ${escapeHtml(target.uid)}</span><strong>Новый баланс: ${nxAdminEconomyTarget.balance.toLocaleString('ru-RU')} ✦</strong></div>`;
    showToast(direction==='add'?'Очки начислены':'Очки списаны');
    if(nxEconomyUser()&&nxEconomyUser().uid===target.uid){const fresh=await userRef.get();currentUserProfile={...currentUserProfile,...fresh.data()};nxRenderEconomyPage();}
  }catch(e){console.error('[Nexora] admin balance adjustment:',e);showToast(e.message||'Не удалось изменить баланс','error');}
}
window.nxAdminFindEconomyUser=nxAdminFindEconomyUser;
window.nxAdminClearEconomyTarget=nxAdminClearEconomyTarget;
window.nxAdminChangeEconomyBalance=nxAdminChangeEconomyBalance;
async function nxLoadEconomyAdmin(){
  const el=document.getElementById('nxAdminOrders');
  if(!el||!nxIsEconomyAdmin())return;
  try{
    const snap=await db.collection('economyOrders').where('status','==','pending').get();
    const orders=snap.docs.map(d=>({id:d.id,...d.data()}));
    orders.sort((a,b)=>((a.createdAt&&a.createdAt.toMillis)?a.createdAt.toMillis():0)-((b.createdAt&&b.createdAt.toMillis)?b.createdAt.toMillis():0));
    el.innerHTML=orders.length?orders.map(o=>`<div class="nx-admin-order"><div><b>${escapeHtml(o.productName||o.productId||'Заказ')}</b><small>${escapeHtml(o.userId||'')} · ${escapeHtml(o.productId||'')} · ${Number(o.amount)||0} ₽ · код ${escapeHtml(o.paymentCode||'—')} · ID ${escapeHtml(o.id)}</small></div><div class="nx-admin-order-actions"><button onclick="nxReviewEconomyOrder('${o.id}','approve')">Оплата получена</button><button class="is-danger" onclick="nxReviewEconomyOrder('${o.id}','reject')">Отклонить</button></div></div>`).join(''):'<p class="nx-economy-empty">Ожидающих заказов нет.</p>';
  }catch(e){
    console.error('[Nexora] admin orders:',e);
    el.innerHTML='<p class="nx-economy-empty">Не удалось загрузить заказы. Проверь права Firestore Rules.</p>';
  }
}
async function nxReviewEconomyOrder(orderId,decision){
  if(!nxIsEconomyAdmin()||!['approve','reject'].includes(decision))return;
  const question=decision==='approve'?'Ты сверил в DonationAlerts точную сумму и код платежа? После подтверждения один выбранный предмет попадёт пользователю.':'Отклонить заказ? Если деньги поступили, сначала реши вопрос с возвратом.';
  if(!confirm(question))return;
  const orderRef=db.collection('economyOrders').doc(orderId);
  const ledgerRef=db.collection('economyLedger').doc();
  try{
    await db.runTransaction(async tx=>{
      const orderSnap=await tx.get(orderRef);
      if(!orderSnap.exists)throw new Error('Заказ не найден.');
      const order=orderSnap.data();
      if(order.status!=='pending')throw new Error('Заказ уже обработан. Повторная выдача невозможна.');
      if(decision==='reject'){
        tx.update(orderRef,{status:'rejected',reviewedBy:nxEconomyUser().uid,reviewedAt:firebase.firestore.FieldValue.serverTimestamp()});
        return;
      }
      const userRef=db.collection('users').doc(order.userId);
      const userSnap=await tx.get(userRef);
      if(!userSnap.exists)throw new Error('Профиль покупателя не найден.');
      const inventory=Array.isArray(userSnap.data().cosmeticsInventory)?userSnap.data().cosmeticsInventory:[];
      let allItems=[];
      if(order.kind==='case'){
        const pack=NX_CASES.find(x=>x.id===order.productId);
        if(!pack)throw new Error('Кейс заказа отсутствует в каталоге.');
        // Для новых заказов уже сохранён один выбранный предмет.
        // Старые ожидающие заказы с полным списком совместимо сводим к одному случайному предмету.
        const candidates=(Array.isArray(order.grantItemIds)&&order.grantItemIds.length?order.grantItemIds:pack.items).filter(id=>pack.items.includes(id)&&!inventory.includes(id));
        const selected=candidates.length===1?candidates[0]:nxRandomFrom(candidates);
        allItems=selected?[selected]:[];
        if(!allItems.length)throw new Error('В заказе не осталось доступных предметов.');
      }else if(order.kind==='cosmetic'){
        if(!NX_COSMETICS[order.productId])throw new Error('Предмет заказа отсутствует в каталоге.');
        allItems=[order.productId];
      }else throw new Error('Неизвестный тип заказа.');
      const fresh=allItems.filter(itemId=>!inventory.includes(itemId));
      if(!fresh.length)throw new Error('У пользователя уже собраны все предметы заказа. Не подтверждай платёж; проверь возможность возврата.');
      tx.set(userRef,{cosmeticsInventory:[...new Set([...inventory,...fresh])]},{merge:true});
      tx.update(orderRef,{
        status:'fulfilled',
        grantedItemIds:fresh,
        reviewedBy:nxEconomyUser().uid,
        paymentVerifiedAt:firebase.firestore.FieldValue.serverTimestamp(),
        reviewedAt:firebase.firestore.FieldValue.serverTimestamp()
      });
      tx.set(ledgerRef,{uid:order.userId,adminUid:nxEconomyUser().uid,type:'paid_order_fulfilled',orderId,amount:Number(order.amount)||0,itemIds:fresh,createdAt:firebase.firestore.FieldValue.serverTimestamp()});
    });
    showToast(decision==='approve'?'Оплата подтверждена, предметы выданы':'Заказ отклонён');
    await nxLoadEconomyAdmin();
  }catch(e){
    console.error('[Nexora] review order:',e);
    showToast(e.message||'Не удалось обработать заказ','error');
  }
}
let nxProfileInventoryType='all',nxProfileInventoryRarity='all',nxProfileInventorySort='rarity';
let nxCaseOpeningBusy=false;
function nxSetProfileInventoryFilter(group,value){
  if(group==='type')nxProfileInventoryType=value;else if(group==='rarity')nxProfileInventoryRarity=value;else if(group==='sort')nxProfileInventorySort=value;
  const el=document.getElementById('modalUserMessages');if(el)nxRenderProfileInventory(el);
}
function nxRenderProfileInventory(container){
  if(!container)return;
  if(!currentProfileIsMe){container.innerHTML='<div class="np-profile-empty">Инвентарь доступен только владельцу профиля.</div>';return;}
  const owned=nxOwnedCosmetics();
  let items=owned.map(id=>NX_COSMETICS[id]).filter(Boolean);
  if(nxProfileInventoryType!=='all')items=items.filter(x=>x.type===nxProfileInventoryType);
  if(nxProfileInventoryRarity!=='all')items=items.filter(x=>x.rarity===nxProfileInventoryRarity);
  const rank={'Обычный':1,'Редкий':2,'Эпический':3,'Легендарный':4};
  if(nxProfileInventorySort==='rarity')items.sort((a,b)=>(rank[b.rarity]||0)-(rank[a.rarity]||0)||a.name.localeCompare(b.name,'ru'));
  else if(nxProfileInventorySort==='name')items.sort((a,b)=>a.name.localeCompare(b.name,'ru'));
  else if(nxProfileInventorySort==='type')items.sort((a,b)=>a.type.localeCompare(b.type,'ru'));
  container.innerHTML=`<div class="nx-profile-inventory"><div class="nx-profile-inventory-head"><div><span class="nx-arcade-kicker">MY COLLECTION</span><h3>Мой инвентарь</h3><p>${owned.length} предметов собрано</p></div></div><div class="nx-inventory-filters"><label>Тип<select onchange="nxSetProfileInventoryFilter('type',this.value)"><option value="all" ${nxProfileInventoryType==='all'?'selected':''}>Все предметы</option><option value="badge" ${nxProfileInventoryType==='badge'?'selected':''}>Значки</option><option value="frame" ${nxProfileInventoryType==='frame'?'selected':''}>Рамки</option><option value="theme" ${nxProfileInventoryType==='theme'?'selected':''}>Темы профиля</option></select></label><label>Редкость<select onchange="nxSetProfileInventoryFilter('rarity',this.value)"><option value="all" ${nxProfileInventoryRarity==='all'?'selected':''}>Любая</option><option ${nxProfileInventoryRarity==='Обычный'?'selected':''}>Обычный</option><option ${nxProfileInventoryRarity==='Редкий'?'selected':''}>Редкий</option><option ${nxProfileInventoryRarity==='Эпический'?'selected':''}>Эпический</option><option ${nxProfileInventoryRarity==='Легендарный'?'selected':''}>Легендарный</option></select></label><label>Сортировка<select onchange="nxSetProfileInventoryFilter('sort',this.value)"><option value="rarity" ${nxProfileInventorySort==='rarity'?'selected':''}>По редкости</option><option value="name" ${nxProfileInventorySort==='name'?'selected':''}>По названию</option><option value="type" ${nxProfileInventorySort==='type'?'selected':''}>По типу</option></select></label></div><div class="nx-profile-inventory-grid">${items.length?items.map(item=>{const equipped=currentUserProfile&&currentUserProfile.equippedCosmetics&&currentUserProfile.equippedCosmetics[item.slot]===item.id;return nxCosmeticCard(item,true,`<button class="nx-cosmetic-action ${equipped?'is-equipped':''}" onclick="${equipped?`nxUnequipCosmetic('${item.slot}')`:`nxEquipCosmetic('${item.id}')`}">${equipped?'Снять':'Надеть'}</button>`);}).join(''):'<div class="nx-economy-empty">По этим фильтрам предметов нет.</div>'}</div></div>`;
}
function nxApplyEquippedCosmetics(data){
  const equipped=data&&data.equippedCosmetics||{},card=document.getElementById('nxProfileCard'),avatar=document.querySelector('.np-avatar-wrap'),badge=document.getElementById('nxProfileEquippedBadge');
  const frame=NX_COSMETICS[equipped.frame],theme=NX_COSMETICS[equipped.theme],badgeItem=NX_COSMETICS[equipped.badge];
  if(avatar)avatar.dataset.nxFrame=frame?frame.className:'none';if(card)card.dataset.nxCosmeticTheme=theme?theme.className:'default';
  if(badge){badge.textContent=badgeItem?badgeItem.icon:'';badge.style.display=badgeItem?'inline-flex':'none';badge.title=badgeItem?badgeItem.name:'';}
}
window.nxSetProfileInventoryFilter=nxSetProfileInventoryFilter;window.nxBuyCosmeticWithPoints=nxBuyCosmeticWithPoints;window.nxOpenCaseWithPoints=nxOpenCaseWithPoints;window.nxCancelPaidOrder=nxCancelPaidOrder;window.nxRevealPaidCase=nxRevealPaidCase;window.nxRenderOrderHistory=nxRenderOrderHistory;window.nxRenderEconomyPage=nxRenderEconomyPage;window.nxCreatePaidOrder=nxCreatePaidOrder;window.nxShowCaseContents=nxShowCaseContents;window.nxShowCaseReveal=nxShowCaseReveal;window.nxCloseCaseReveal=nxCloseCaseReveal;window.nxEquipCosmetic=nxEquipCosmetic;window.nxUnequipCosmetic=nxUnequipCosmetic;window.nxApplyEquippedCosmetics=nxApplyEquippedCosmetics;window.nxReviewEconomyOrder=nxReviewEconomyOrder;

// === NEXORA ARCADE: MONTHLY FIRESTORE COMMUNITY LEADERBOARD ===
// Each month has its own subcollection. The active month changes automatically;
// previous months remain archived and do not need a destructive mass delete.
function nxToggleSidebarArcade(force) {
  const wrap = document.getElementById('nxArcadeSubnav');
  const toggle = document.getElementById('nxArcadeNavToggle');
  if (!wrap || !toggle) return;
  if (document.body.classList.contains('sidebar-collapsed')) {
    wrap.hidden = true; toggle.setAttribute('aria-expanded','false'); toggle.classList.remove('is-expanded');
    if (typeof switchTab === 'function') switchTab('arcade'); nxShowArcadeTab('mini'); return;
  }
  const open = typeof force === 'boolean' ? force : wrap.hidden;
  wrap.hidden = !open; toggle.setAttribute('aria-expanded', open ? 'true' : 'false'); toggle.classList.toggle('is-expanded', open);
}
function nxOpenArcadeSection(section) {
  if (!document.body.classList.contains('sidebar-collapsed')) nxToggleSidebarArcade(true);
  else { const w=document.getElementById('nxArcadeSubnav'),t=document.getElementById('nxArcadeNavToggle'); if(w)w.hidden=true; if(t){t.setAttribute('aria-expanded','false');t.classList.remove('is-expanded');} }
  switchTab('arcade'); nxShowArcadeTab(section);
}
window.nxToggleSidebarArcade = nxToggleSidebarArcade;
window.nxOpenArcadeSection = nxOpenArcadeSection;
function nxShowArcadeTab(tab) {
  document.querySelectorAll('[data-arcade-tab]').forEach(b => { const active=b.dataset.arcadeTab===tab; b.classList.toggle('is-active',active); b.setAttribute('aria-selected',active?'true':'false'); });
  document.querySelectorAll('[data-arcade-panel]').forEach(p => p.classList.toggle('is-active',p.dataset.arcadePanel===tab));
  document.querySelectorAll('[data-arcade-side]').forEach(b => b.classList.toggle('is-active',b.dataset.arcadeSide===tab));
  if (tab==='leaderboard') nxLoadLeaderboard(); if (tab==='stats') nxLoadMyArcadeStats();
  if (tab==='cases' || tab==='shop') nxRenderEconomyPage();
}
function nxArcadeUsername() {
  const raw=(typeof currentUserProfile!=='undefined'&&currentUserProfile&&currentUserProfile.username)||(auth&&auth.currentUser&&auth.currentUser.displayName)||'Игрок';
  return String(raw).replace(/[<>]/g,'').slice(0,32)||'Игрок';
}
function nxArcadeMonthKey() { return new Date().toISOString().slice(0,7); }
function nxMonthlyScoresRef() { return db.collection('arcadeMonthlyScores').doc(nxArcadeMonthKey()).collection('users'); }
async function nxAwardArcadePoints(points, gameKey, reactionMs) {
  // Клиентская выдача баланса небезопасна, поэтому очки за мини-игры отключены.
  showToast('Игровые награды за очки временно отключены.');
}
function nxEscapeBoardText(value) { return String(value==null?'':value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
async function nxFetchDocsByIds(collectionRef, ids) {
  const out=[]; const unique=[...new Set(ids.filter(Boolean))];
  for(let i=0;i<unique.length;i+=30){ const part=unique.slice(i,i+30); if(!part.length)continue; const snap=await collectionRef.where(firebase.firestore.FieldPath.documentId(),'in',part).get(); snap.forEach(d=>out.push(d)); }
  return out;
}
async function nxLoadLeaderboard() {
  const body=document.getElementById('nxLeaderboardRows'), status=document.getElementById('nxBoardStatus');
  if(!body||typeof db==='undefined')return;
  body.innerHTML='<tr><td class="nx-board-empty" colspan="5">Загружаем рейтинг…</td></tr>';
  const month=nxArcadeMonthKey(); if(status)status.textContent=`Рейтинг за ${month} · друзья отображаются даже без набранных очков`;
  try {
    const topSnap=await nxMonthlyScoresRef().orderBy('points','desc').limit(100).get();
    const friendIds=(typeof currentUserProfile!=='undefined'&&currentUserProfile&&Array.isArray(currentUserProfile.friends))?currentUserProfile.friends:[];
    const ids=[...new Set([...friendIds,...(auth&&auth.currentUser?[auth.currentUser.uid]:[])])];
    const [friendProfiles,friendScores]=ids.length?await Promise.all([nxFetchDocsByIds(db.collection('users'),ids),nxFetchDocsByIds(nxMonthlyScoresRef(),ids)]):[[],[]];
    const rows=new Map();
    topSnap.forEach(d=>rows.set(d.id,{uid:d.id,...d.data()}));
    const profiles=new Map(friendProfiles.map(d=>[d.id,d.data()]));
    friendScores.forEach(d=>rows.set(d.id,{...rows.get(d.id),uid:d.id,...d.data()}));
    ids.forEach(uid=>{if(!rows.has(uid)){const p=profiles.get(uid)||{};rows.set(uid,{uid,username:p.username||'Игрок',points:0,gamesPlayed:0,bestReactionMs:null,updatedAt:null});} else if(!rows.get(uid).username){rows.get(uid).username=(profiles.get(uid)||{}).username||'Игрок';}});
    const docs=[...rows.values()].sort((a,b)=>(Number(b.points)||0)-(Number(a.points)||0)||String(a.username).localeCompare(String(b.username),'ru'));
    if(!docs.length){body.innerHTML='<tr><td class="nx-board-empty" colspan="5">Пока никто не играл в этом месяце. Пригласи друзей и начните рейтинг вместе!</td></tr>';nxRenderMyStatsFromDocs([]);return;}
    body.innerHTML=docs.map((d,i)=>{const updated=d.updatedAt&&d.updatedAt.toDate?d.updatedAt.toDate().toLocaleDateString('ru-RU'):'—';const me=auth&&auth.currentUser&&auth.currentUser.uid===d.uid;return `<tr${me?' class="is-me"':''}><td>#${i+1}</td><td>${nxEscapeBoardText(d.username||'Игрок')}${me?' <b>(ты)</b>':''}</td><td><b>${Math.max(0,Number(d.points)||0)}</b></td><td>${Math.max(0,Number(d.gamesPlayed)||0)}</td><td>${updated}</td></tr>`;}).join('');
    nxRenderMyStatsFromDocs(docs);
  } catch(err){console.error('[Nexora Arcade] leaderboard read failed:',err);body.innerHTML='<tr><td class="nx-board-empty" colspan="5">Не удалось загрузить рейтинг. Проверьте Firestore Rules и подключение.</td></tr>';if(status)status.textContent='Ошибка чтения месячного рейтинга.';}
}
function nxRenderMyStatsFromDocs(docs) {
  const uid=auth&&auth.currentUser&&auth.currentUser.uid;if(!uid)return;
  const idx=docs.findIndex(d=>d.uid===uid||d.id===uid), doc=idx>=0?docs[idx]:null;
  const rank=document.getElementById('nxMyRank'),pts=document.getElementById('nxMyPoints'),games=document.getElementById('nxMyGames'),reaction=document.getElementById('nxMyReaction');
  if(rank)rank.textContent=idx>=0?`#${idx+1}`:'Вне топ-100';if(pts)pts.textContent=String(doc?doc.points||0:0);if(games)games.textContent=String(doc?doc.gamesPlayed||0:0);if(reaction)reaction.textContent=doc&&doc.bestReactionMs?`${doc.bestReactionMs} мс`:'—';
}
async function nxLoadMyArcadeStats() {
  const status=document.getElementById('nxMyStatsStatus');if(!auth||!auth.currentUser){if(status)status.textContent='Войди в аккаунт, чтобы увидеть статистику.';return;}
  try { const mine=await nxMonthlyScoresRef().doc(auth.currentUser.uid).get();const data=mine.exists?mine.data():{};const top=await nxMonthlyScoresRef().orderBy('points','desc').limit(100).get();nxRenderMyStatsFromDocs(top.docs.map(d=>({uid:d.id,...d.data()})));if(!top.docs.some(d=>d.id===auth.currentUser.uid)){document.getElementById('nxMyRank').textContent='Вне топ-100';document.getElementById('nxMyPoints').textContent=String(data.points||0);document.getElementById('nxMyGames').textContent=String(data.gamesPlayed||0);document.getElementById('nxMyReaction').textContent=data.bestReactionMs?`${data.bestReactionMs} мс`:'—';}if(status)status.textContent=`Личная статистика за ${nxArcadeMonthKey()}. Новый рейтинг начинается автоматически каждый месяц.`; }
  catch(err){console.warn('[Nexora Arcade] personal stats failed:',err);if(status)status.textContent='Не удалось загрузить статистику. Проверь Firestore Rules.';}
}
window.nxShowArcadeTab=nxShowArcadeTab;window.nxLoadLeaderboard=nxLoadLeaderboard;window.nxLoadMyArcadeStats=nxLoadMyArcadeStats;


// ============================================================================
// === УВЕДОМЛЕНИЯ (колокольчик в шапке + рассылка от админа из модорки) ===
// ============================================================================
// Как это работает:
//  - Все уведомления лежат в одной коллекции Firestore: primaryDb.collection('notifications').
//    Документ: { title, body, authorName, createdAt, readBy: [uid, uid, ...] }.
//  - Админ (через "Отправить уведомление всем" в админ-панели) добавляет туда документ
//    с заголовком и текстом. Уведомления НЕ удаляются автоматически и НЕ пропадают
//    через 24 часа — они остаются в колокольчике, пока пользователь сам не отметит
//    их прочитанными.
//  - У КАЖДОГО клиента работает live-подписка (onSnapshot) на последние 50 уведомлений,
//    поэтому новые уведомления прилетают сразу же, без перезагрузки страницы.
//  - "Прочитано" для авторизованных хранится прямо в документе (поле readBy, через
//    arrayUnion) — значит статус синхронизируется между устройствами и Telegram-аккаунтами.
//    Для гостей (без входа) читаем/пишем список id прочитанных уведомлений в localStorage,
//    т.к. у гостя нет стабильного uid в базе.
//  - Клик по заголовку в списке открывает модалку с полным текстом уведомления и сразу
//    отмечает его прочитанным. Кнопка-галочка в шапке дропдауна отмечает прочитанными
//    сразу все уведомления одним нажатием.
let notifListenerUnsub = null;
let personalNotifListenerUnsub = null;
let latestNotifications = [];
let broadcastNotifications = [];
let personalNotifications = [];
let notifActiveFilter = 'all';

// Отправить персональное уведомление конкретному пользователю (лайк/комментарий/подписка).
// Перед записью проверяем его настройки уведомлений (users/{uid}.notifSettings), по умолчанию — включено.
function sendPersonalNotification(targetUserId, type, title, body) {
  if (!targetUserId) return;
  const currentUser = (typeof auth !== 'undefined' && auth) ? auth.currentUser : null;
  if (currentUser && targetUserId === currentUser.uid) return; // не уведомляем самого себя

  const settingsKeyMap = { like: 'likes', comment: 'comments', reply: 'comments', subscribe: 'subscribes' };
  const settingsKey = settingsKeyMap[type];

  db.collection('users').doc(targetUserId).get().then(doc => {
    const data = doc.exists ? doc.data() : {};
    const notifSettings = data.notifSettings || {};
    if (settingsKey && notifSettings[settingsKey] === false) return; // пользователь отключил этот тип

    db.collection('users').doc(targetUserId).collection('notifications').add({
      type: type,
      title: title,
      body: body,
      read: false,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    }).catch(err => console.warn('Не удалось отправить персональное уведомление:', err));
  }).catch(err => console.warn('Не удалось проверить настройки уведомлений получателя:', err));
}
// Флаг: первая порция уведомлений с сервера уже отрисована.
// Пока false — новые/старые документы считаются "историей" и НЕ показываются как всплывающий toast.
// Это и убирает баг с уведомлением "техработы", которое вылезало заново при каждом заходе на сайт.
let notifFirstLoadDone = false;

// ---- Прочитанные уведомления гостя (без входа) храним в localStorage ----
function getGuestReadNotifIds() {
  try { return new Set(JSON.parse(localStorage.getItem('notif_read_guest') || '[]')); } catch (e) { return new Set(); }
}
// Сохранить набор прочитанных гостем ID уведомлений
function saveGuestReadNotifIds(idsSet) {
  try { localStorage.setItem('notif_read_guest', JSON.stringify(Array.from(idsSet))); } catch (e) {}
}

// ---- Удалённые ("скрытые") пользователем уведомления — чтобы не висели вечно ----
function currentNotifStorageKey() {
  const user = (typeof auth !== 'undefined' && auth) ? auth.currentUser : null;
  return 'notif_dismissed_' + (user ? user.uid : 'guest');
}
// Получить набор скрытых пользователем уведомлений
function getDismissedNotifIds() {
  try { return new Set(JSON.parse(localStorage.getItem(currentNotifStorageKey()) || '[]')); } catch (e) { return new Set(); }
}
// Сохранить набор скрытых пользователем уведомлений
function saveDismissedNotifIds(idsSet) {
  try { localStorage.setItem(currentNotifStorageKey(), JSON.stringify(Array.from(idsSet))); } catch (e) {}
}

// Прочитано ли конкретное уведомление текущим пользователем (или гостем)
function isNotifRead(n) {
  if (n.personal) return !!n.read;
  const user = (typeof auth !== 'undefined' && auth) ? auth.currentUser : null;
  if (user) return (n.readBy || []).indexOf(user.uid) !== -1;
  return getGuestReadNotifIds().has(n.id);
}

// Объединить широковещательные и персональные уведомления в один отсортированный список и перерисовать
function mergeAndRenderNotifications() {
  latestNotifications = broadcastNotifications.concat(personalNotifications)
    .filter(n => !n.adminOnly || isAdmin())
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 80);
  renderNotifications();
}

// Запускаем один раз при загрузке сайта — работает и для гостей, и для авторизованных
function startNotificationsListener() {
  if (notifListenerUnsub) return; // уже слушаем, повторно не подписываемся
  notifListenerUnsub = primaryDb.collection('notifications')
    .orderBy('createdAt', 'desc')
    .limit(50)
    .onSnapshot((snapshot) => {
      const dismissed = getDismissedNotifIds();

      broadcastNotifications = snapshot.docs
        .map((doc) => {
          const data = doc.data();
          const ts = (data.createdAt && typeof data.createdAt.toDate === 'function')
            ? data.createdAt.toDate().getTime()
            : Date.now(); // пока serverTimestamp не подтвердился локально — считаем "только что"
          return {
            id: doc.id,
            type: 'system',
            personal: false,
            title: data.title || 'Уведомление',
            body: data.body || '',
            authorName: data.authorName || '',
            readBy: data.readBy || [],
            adminOnly: !!data.adminOnly,
            ts: ts
          };
        })
        .filter((n) => !dismissed.has(n.id)); // скрытые пользователем не показываем вообще; adminOnly фильтруется при рендере

      mergeAndRenderNotifications();

      // Всплывающий toast показываем ТОЛЬКО для новых уведомлений, пришедших ПОСЛЕ
      // того, как страница уже открылась. При самом заходе на сайт (первая загрузка
      // истории уведомлений) toast НЕ показываем — иначе он вылезал бы заново каждый раз.
      if (notifFirstLoadDone) {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const n = broadcastNotifications.find((x) => x.id === change.doc.id);
            if (n && !isNotifRead(n)) showPushToast(n);
          }
        });
      }
      notifFirstLoadDone = true;
    }, (err) => {
      console.warn('Не удалось подписаться на уведомления:', err);
    });
}

// Флаг: первая порция ПЕРСОНАЛЬНЫХ уведомлений уже отрисована (свой аналог notifFirstLoadDone)
let personalNotifFirstLoadDone = false;

// Запустить подписку на персональные уведомления (лайки/комментарии/подписки) — только для авторизованных
function startPersonalNotificationsListener(uid) {
  stopPersonalNotificationsListener();
  personalNotifFirstLoadDone = false;
  personalNotifListenerUnsub = db.collection('users').doc(uid).collection('notifications')
    .orderBy('createdAt', 'desc')
    .limit(50)
    .onSnapshot((snapshot) => {
      const dismissed = getDismissedNotifIds();
      personalNotifications = snapshot.docs.map((doc) => {
        const data = doc.data();
        const ts = (data.createdAt && typeof data.createdAt.toDate === 'function')
          ? data.createdAt.toDate().getTime()
          : Date.now();
        return {
          id: doc.id,
          type: data.type || 'system',
          personal: true,
          title: data.title || 'Уведомление',
          body: data.body || '',
          authorName: '',
          read: !!data.read,
          ts: ts
        };
      }).filter((n) => !dismissed.has(n.id));

      mergeAndRenderNotifications();

      if (personalNotifFirstLoadDone) {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const n = personalNotifications.find((x) => x.id === change.doc.id);
            if (n && !isNotifRead(n)) showPushToast(n);
          }
        });
      }
      personalNotifFirstLoadDone = true;
    }, (err) => {
      console.warn('Не удалось подписаться на персональные уведомления:', err);
    });
}

// Остановить подписку на персональные уведомления (например, при выходе из аккаунта)
function stopPersonalNotificationsListener() {
  if (personalNotifListenerUnsub) {
    personalNotifListenerUnsub();
    personalNotifListenerUnsub = null;
  }
  personalNotifications = [];
  mergeAndRenderNotifications();
}
window.startPersonalNotificationsListener = startPersonalNotificationsListener;
window.stopPersonalNotificationsListener = stopPersonalNotificationsListener;

// Всплывающее push-уведомление в правом верхнем углу (клик -> открыть полностью)
function showPushToast(n) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const shortBody = n.body.length > 100 ? n.body.slice(0, 100).trim() + '…' : n.body;

  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `
    <div class="toast-icon">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
    </div>
    <div class="toast-body">
      <div class="toast-title">${escapeHtml(n.title)}</div>
      <div class="toast-text">${escapeHtml(shortBody)}</div>
    </div>
    <button class="toast-close" title="Закрыть">✕</button>
    <div class="toast-progress"></div>
  `;

  el.addEventListener('click', () => {
    hidePushToast(el);
    openNotifDetail(n.id);
  });
  el.querySelector('.toast-close').addEventListener('click', (e) => {
    e.stopPropagation();
    hidePushToast(el);
  });

  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));

  const autoHideTimer = setTimeout(() => hidePushToast(el), 7000);
  el._autoHideTimer = autoHideTimer;
}

// Скрыть и удалить всплывающий toast с уведомлением
function hidePushToast(el) {
  if (!el || el._hiding) return;
  el._hiding = true;
  if (el._autoHideTimer) clearTimeout(el._autoHideTimer);
  el.classList.remove('show');
  el.classList.add('hide');
  setTimeout(() => el.remove(), 400);
}

// Отрисовать список уведомлений в дропдауне + пересчитать бейдж непрочитанных
function renderNotifications() {
  const listEl = document.getElementById('notifList');
  const badgeEl = document.getElementById('notifBadge');
  if (!listEl || !badgeEl) return;

  const unreadCount = latestNotifications.filter((n) => !isNotifRead(n)).length;
  const mbnBadgeEl = document.getElementById('mbnNotifBadge');
  const settingsBadgeEl = document.getElementById('settingsNotifBadge');

  if (unreadCount > 0) {
    badgeEl.textContent = unreadCount > 9 ? '9+' : String(unreadCount);
    badgeEl.style.display = 'flex';
    if (mbnBadgeEl) { mbnBadgeEl.textContent = badgeEl.textContent; mbnBadgeEl.style.display = 'flex'; }
    if (settingsBadgeEl) { settingsBadgeEl.textContent = badgeEl.textContent; settingsBadgeEl.style.display = 'flex'; }
  } else {
    badgeEl.style.display = 'none';
    if (mbnBadgeEl) mbnBadgeEl.style.display = 'none';
    if (settingsBadgeEl) settingsBadgeEl.style.display = 'none';
  }

  if (latestNotifications.length === 0) {
    listEl.innerHTML = '<div class="notif-empty">Пока нет уведомлений</div>';
    return;
  }

  const filtered = notifActiveFilter === 'all'
    ? latestNotifications
    : latestNotifications.filter((n) => n.type === notifActiveFilter);

  if (filtered.length === 0) {
    listEl.innerHTML = '<div class="notif-empty">Нет уведомлений в этой категории</div>';
    return;
  }

  const typeIcons = {
    like: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    comment: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
    subscribe: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>',
    system: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>'
  };

  listEl.innerHTML = filtered.map((n) => {
    const unread = !isNotifRead(n);
    const icon = typeIcons[n.type] || typeIcons.system;
    return `
      <div class="notif-item${unread ? ' unread' : ''}" onclick="openNotifDetail('${n.id}')">
        ${unread ? '<span class="notif-dot" title="Не прочитано"></span>' : ''}
        <div class="notif-item-type-icon type-${n.type}">${icon}</div>
        <div class="notif-item-body">
          <div class="notif-item-title">${escapeHtml(n.title)}</div>
          <div class="notif-item-time">${formatNotifTime(n.ts)}${n.authorName ? ' · ' + escapeHtml(n.authorName) : ''}</div>
        </div>
        <button class="notif-item-delete" title="Удалить уведомление" onclick="event.stopPropagation(); dismissNotification('${n.id}')">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"></path></svg>
        </button>
      </div>
    `;
  }).join('');
}

// Переключить активную вкладку-фильтр в дропдауне уведомлений
window.setNotifFilter = function (type) {
  notifActiveFilter = type;
  const row = document.getElementById('notifFilterRow');
  if (row) {
    row.querySelectorAll('.notif-filter-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-filter') === type);
    });
  }
  renderNotifications();
};

// Удалить одно уведомление из своего списка (персональные удаляются полностью — это личная копия;
// широковещательные — у обычного юзера скрываются только у себя, у админа удаляются для всех)
window.dismissNotification = function (id) {
  const n = latestNotifications.find((x) => x.id === id);
  if (!n) return;

  if (n.personal) {
    // Правила Firestore разрешают удаление документов только админам, поэтому свои
    // персональные уведомления обычный пользователь просто скрывает у себя (как и рассылки).
    const set = getDismissedNotifIds();
    set.add(id);
    saveDismissedNotifIds(set);
    personalNotifications = personalNotifications.filter((x) => x.id !== id);
    mergeAndRenderNotifications();
    return;
  }

  if (typeof isAdmin === 'function' && isAdmin()) {
    primaryDb.collection('notifications').doc(id).delete().catch(() => {
      showToast('Ошибка удаления уведомления', 'error');
    });
    // Локально уберём сразу, не дожидаясь снепшота
    broadcastNotifications = broadcastNotifications.filter((x) => x.id !== id);
    mergeAndRenderNotifications();
    return;
  }

  const set = getDismissedNotifIds();
  set.add(id);
  saveDismissedNotifIds(set);
  broadcastNotifications = broadcastNotifications.filter((x) => x.id !== id);
  mergeAndRenderNotifications();
};

// Человекочитаемое "N минут/часов назад" для уведомления
function formatNotifTime(ts) {
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'только что';
  if (diffMin < 60) return diffMin + ' мин назад';
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return diffH + ' ч назад';
  const diffDays = Math.floor(diffH / 24);
  return diffDays + ' дн назад';
}

// Кнопка "Войти/Профиль" в нижнем мобильном меню — переиспользуем существующий
// дропдаун профиля из шапки сайта (там уже есть вход/регистрация/профиль/выход).
window.handleMobileBottomNavAuth = function () {
  const profileMenuBtn = document.getElementById('profileMenuBtn');
  if (profileMenuBtn) profileMenuBtn.click();
};

// Открыть/закрыть дропдаун уведомлений
window.toggleNotifDropdown = function () {
  const dd = document.getElementById('notifDropdown');
  if (!dd) return;
  const willOpen = !dd.classList.contains('show');
  const profileDropdownEl = document.getElementById('profileDropdown');
  if (profileDropdownEl) profileDropdownEl.classList.remove('show');
  dd.classList.toggle('show', willOpen);
};

// Отметить одно уведомление прочитанным (локально мгновенно + запись в Firestore/localStorage)
function markNotifRead(n) {
  if (isNotifRead(n)) return;

  if (n.personal) {
    n.read = true;
    const user = (typeof auth !== 'undefined' && auth) ? auth.currentUser : null;
    if (user) {
      db.collection('users').doc(user.uid).collection('notifications').doc(n.id).update({ read: true }).catch(() => {});
    }
    renderNotifications();
    return;
  }

  const user = (typeof auth !== 'undefined' && auth) ? auth.currentUser : null;
  if (user) {
    n.readBy = (n.readBy || []).concat(user.uid);
    primaryDb.collection('notifications').doc(n.id).update({
      readBy: firebase.firestore.FieldValue.arrayUnion(user.uid)
    }).catch(() => {});
  } else {
    const set = getGuestReadNotifIds();
    set.add(n.id);
    saveGuestReadNotifIds(set);
  }
  renderNotifications();
}

// Открыть подробный просмотр уведомления (заголовок в списке -> полный текст в модалке)
window.openNotifDetail = function (id) {
  const n = latestNotifications.find((x) => x.id === id);
  if (!n) return;
  const titleEl = document.getElementById('notifDetailTitle');
  const timeEl = document.getElementById('notifDetailTime');
  const bodyEl = document.getElementById('notifDetailBody');
  if (titleEl) titleEl.textContent = n.title;
  if (timeEl) timeEl.textContent = formatNotifTime(n.ts) + (n.authorName ? ' · ' + n.authorName : '');
  if (bodyEl) bodyEl.textContent = n.body;

  const dd = document.getElementById('notifDropdown');
  if (dd) dd.classList.remove('show');
  const modal = document.getElementById('notifDetailModal');
  if (modal) modal.classList.add('show');

  markNotifRead(n);
};
window.closeNotifDetailModal = function () {
  const modal = document.getElementById('notifDetailModal');
  if (modal) modal.classList.remove('show');
};

// Отметить ВСЕ уведомления прочитанными одной кнопкой
window.markAllNotificationsRead = function (e) {
  if (e) e.stopPropagation();
  const unread = latestNotifications.filter((n) => !isNotifRead(n));
  if (unread.length === 0) return;

  const user = (typeof auth !== 'undefined' && auth) ? auth.currentUser : null;
  if (user) {
    const batch = primaryDb.batch();
    unread.forEach((n) => {
      if (n.personal) {
        n.read = true;
        batch.update(db.collection('users').doc(user.uid).collection('notifications').doc(n.id), { read: true });
      } else {
        n.readBy = (n.readBy || []).concat(user.uid);
        batch.update(primaryDb.collection('notifications').doc(n.id), {
          readBy: firebase.firestore.FieldValue.arrayUnion(user.uid)
        });
      }
    });
    batch.commit().catch(() => {});
  } else {
    const set = getGuestReadNotifIds();
    unread.forEach((n) => set.add(n.id));
    saveGuestReadNotifIds(set);
  }
  renderNotifications();
  showToast('Все уведомления отмечены прочитанными');
};

/* ---- Рассылка уведомления всем пользователям (доступно только админу) ---- */
window.openNotifyAdminModal = function () {
  if (!isAdmin()) { showToast('Недостаточно прав!', 'error'); return; }
  const titleInput = document.getElementById('broadcastNotifTitleInput');
  const bodyInput = document.getElementById('broadcastNotifInput');
  if (titleInput) titleInput.value = '';
  if (bodyInput) bodyInput.value = '';
  window.updateBroadcastCharCounter();
  const modal = document.getElementById('notifyAdminModal');
  if (modal) modal.classList.add('show');
};
window.closeNotifyAdminModal = function () {
  const modal = document.getElementById('notifyAdminModal');
  if (modal) modal.classList.remove('show');
};
window.updateBroadcastCharCounter = function () {
  const bodyInput = document.getElementById('broadcastNotifInput');
  const counter = document.getElementById('broadcastCharCounter');
  if (bodyInput && counter) counter.textContent = bodyInput.value.length + ' / 600';
};
window.sendBroadcastNotification = function () {
  if (!isAdmin()) { showToast('Недостаточно прав!', 'error'); return; }
  const titleInput = document.getElementById('broadcastNotifTitleInput');
  const bodyInput = document.getElementById('broadcastNotifInput');
  const title = titleInput ? titleInput.value.trim() : '';
  const body = bodyInput ? bodyInput.value.trim() : '';
  if (!title) { showToast('Введите заголовок уведомления', 'error'); return; }
  if (!body) { showToast('Введите текст уведомления', 'error'); return; }

  const user = auth.currentUser;
  showActionLoader('Отправка уведомления...');
  primaryDb.collection('notifications').add({
    title: title,
    body: body,
    authorName: (user && (user.displayName || user.email)) || 'Админ',
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    readBy: []
  }).then(() => {
    hideActionLoader();
    showToast('Уведомление отправлено всем 🔔');
    window.closeNotifyAdminModal();
  }).catch((err) => {
    hideActionLoader();
    showToast('Ошибка отправки: ' + err.message, 'error');
  });
};

// Подписка стартует сразу при загрузке скрипта — уведомления видны и гостям, и авторизованным
startNotificationsListener();
// ============================================================================
// === /УВЕДОМЛЕНИЯ ===
// ============================================================================

// ===================== /КОРОБКА СЕКРЕТОВ =====================



// ===================== ШТОРКА ПРОФИЛЯ (нижнее мобильное меню) =====================
window.toggleProfileSheet = function () {
  const overlay = document.getElementById('mpsOverlay');
  if (!overlay) return;
  overlay.classList.toggle('show');
};

window.closeProfileSheet = function () {
  const overlay = document.getElementById('mpsOverlay');
  if (overlay) overlay.classList.remove('show');
};

// Клик по последней кнопке нижнего мобильного меню: гостю сразу открываем вход,
// авторизованному — обычную шторку профиля (метка кнопки обновляется в updateDropdownUI)
window.handleMbnProfileClick = function () {
  if (auth.currentUser) {
    toggleProfileSheet();
  } else {
    openLoginModal();
  }
};
// ===================== /ШТОРКА ПРОФИЛЯ =====================


// ===================== АУДИОПЛЕЕР ПОСТА (как в референсе) =====================
(function () {
  const ICON_PLAY  = '<svg class="ap-ico-play" viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>';
  const ICON_PAUSE = '<svg class="ap-ico-pause" viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><rect x="6" y="4" width="4.5" height="16" rx="1"/><rect x="13.5" y="4" width="4.5" height="16" rx="1"/></svg>';
  const ICON_VOL   = '<svg class="ap-ico-vol" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none"/></svg>';
  const ICON_MUTE  = '<svg class="ap-ico-mute" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5" fill="none"/></svg>';

  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  window.buildAudioPlayerHTML = function (src, name) {
    return `
      <div class="reel-audio-frame">
        <div class="ap">
          <audio preload="metadata" src="${escapeHtml(src)}"></audio>
          <div class="ap-top">
            <button type="button" class="ap-play" aria-label="Воспроизвести / пауза">${ICON_PLAY}${ICON_PAUSE}</button>
            <div class="ap-name" title="${esc(name)}">${esc(name)}</div>
            <input type="range" class="ap-vol" min="0" max="1" step="0.01" value="0.5" style="--p:50%" aria-label="Громкость">
            <button type="button" class="ap-mute" aria-label="Выключить звук">${ICON_VOL}${ICON_MUTE}</button>
          </div>
          <input type="range" class="ap-seek" min="0" max="1000" step="1" value="0" style="--p:0%" aria-label="Перемотка">
        </div>
      </div>`;
  };

  function fill(el) {
    const min = parseFloat(el.min) || 0, max = parseFloat(el.max) || 1;
    el.style.setProperty('--p', (((parseFloat(el.value) - min) / (max - min)) * 100) + '%');
  }
  function initAudio(a, ap) {
    if (a.dataset.apInit) return;
    a.dataset.apInit = '1';
    a.volume = parseFloat(ap.querySelector('.ap-vol').value);
  }
  function syncTime(ap) {
    const a = ap.querySelector('audio'), seek = ap.querySelector('.ap-seek');
    seek.value = (a.duration && isFinite(a.duration)) ? (a.currentTime / a.duration) * 1000 : 0;
    fill(seek);
  }
  function syncVolume(ap) {
    const a = ap.querySelector('audio');
    ap.classList.toggle('is-muted', a.muted || a.volume === 0);
  }

  document.addEventListener('click', function (e) {
    const play = e.target.closest && e.target.closest('.ap-play');
    if (play) {
      e.stopPropagation();
      const ap = play.closest('.ap'), a = ap.querySelector('audio');
      initAudio(a, ap);
      if (a.paused) {
        document.querySelectorAll('.ap audio').forEach((o) => { if (o !== a) o.pause(); });
        const p = a.play();
        if (p && p.catch) p.catch(() => {});
      } else {
        a.pause();
      }
      return;
    }
    const mute = e.target.closest && e.target.closest('.ap-mute');
    if (mute) {
      e.stopPropagation();
      const ap = mute.closest('.ap'), a = ap.querySelector('audio');
      initAudio(a, ap);
      if (a.volume === 0) { a.volume = 0.5; ap.querySelector('.ap-vol').value = 0.5; fill(ap.querySelector('.ap-vol')); }
      a.muted = !a.muted;
      syncVolume(ap);
    }
  });

  document.addEventListener('input', function (e) {
    const t = e.target;
    if (!t.classList) return;
    if (t.classList.contains('ap-seek')) {
      const ap = t.closest('.ap'), a = ap.querySelector('audio');
      if (a.duration && isFinite(a.duration)) a.currentTime = (t.value / 1000) * a.duration;
      fill(t);
    } else if (t.classList.contains('ap-vol')) {
      const ap = t.closest('.ap'), a = ap.querySelector('audio');
      initAudio(a, ap);
      a.volume = parseFloat(t.value);
      a.muted = false;
      fill(t);
      syncVolume(ap);
    }
  });

  // Медиа-события не всплывают — слушаем в фазе перехвата
  ['timeupdate', 'loadedmetadata', 'durationchange', 'play', 'pause', 'ended'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      const a = e.target;
      if (!a || a.tagName !== 'AUDIO') return;
      const ap = a.closest('.ap');
      if (!ap) return;
      ap.classList.toggle('is-playing', !a.paused && !a.ended);
      syncTime(ap);
    }, true);
  });
})();


/* КНОПКА «НАВЕРХ» — слева снизу, появляется при прокрутке вниз на любой вкладке */
(function () {
  const btn = document.getElementById('scrollTopBtn');
  if (!btn) return;
  function getY() {
    return window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
  }
  function update() {
    btn.classList.toggle('show', getY() > 400);
  }
  window.addEventListener('scroll', update, {passive: true});
  window.addEventListener('resize', update);
  btn.addEventListener('click', function () {
    window.scrollTo({top: 0, behavior: 'smooth'});
  });
  update();
})();

// ===================== ГЛАВНАЯ, ПОДПИСКИ, ССЫЛКИ НА РАЗДЕЛЫ =====================
var nxFeedSubsOnly = false;

function nxSetFeedScope(subsOnly) {
  if (subsOnly && !auth.currentUser) { openLoginModal(); return; }
  nxFeedSubsOnly = subsOnly;
  document.getElementById('nxFeedAll').classList.toggle('active', !subsOnly);
  document.getElementById('nxFeedSubs').classList.toggle('active', subsOnly);
  renderPhotosGrid();
}

function nxIsPost(m) { return !!(m.image || m.isTextOnly); }

function nxHomeCard(title, meta, image, onClick) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'nx-home-card';
  card.onclick = onClick;
  if (image) {
    const img = document.createElement('img');
    img.src = image; img.alt = ''; img.loading = 'lazy';
    img.onerror = () => img.remove();
    card.appendChild(img);
  }
  const strong = document.createElement('strong');
  strong.textContent = title;
  const small = document.createElement('small');
  small.textContent = meta || '';
  card.append(strong, small);
  return card;
}

function nxRenderHome() {
  const postsBox = document.getElementById('nxHomePosts');
  const videoBox = document.getElementById('nxHomeVideo');
  if (!postsBox || !videoBox) return;
  const time = m => (m.createdAt && m.createdAt.toMillis && m.createdAt.toMillis()) || m.localTime || 0;
  const posts = currentMessagesList
    .filter(m => nxIsPost(m) && m.accessMode !== 'link' && !m.isNSFW && !isBlockedName(m.author) && !isAuthorHidden(m))
    .sort((a, b) => time(b) - time(a))
    .slice(0, 4);
  postsBox.replaceChildren(...posts.map(p => {
    const src = String(p.image || '');
    const isPicture = /^data:image\/|\.(jpe?g|png|webp|gif)($|[?#])/i.test(src);
    const title = String(p.text || '').split('\n')[0].replace(/\*\*/g, '').slice(0, 80) || 'Без названия';
    return nxHomeCard(title, p.author, isPicture ? src : '', () => openViewPostModal(p.id, posts));
  }));
  document.getElementById('nxHomePostsBox').hidden = !posts.length;

  const top = currentVideosList
    .filter(v => !v.status || v.status === 'approved')
    .sort((a, b) => (b.likes || 0) - (a.likes || 0))[0];
  videoBox.replaceChildren(...(top ? [nxHomeCard(top.title || 'Видео', top.author, top.thumbnailUrl || (top.platform === 'youtube' && top.videoId ? `https://img.youtube.com/vi/${top.videoId}/hqdefault.jpg` : ''), () => switchTab('videos'))] : []));
  document.getElementById('nxHomeVideoBox').hidden = !top;
}

(function () {
  const TABS = ['main', 'photos', 'videos', 'games', 'arcade', 'dm', 'extension', 'settings', 'newpost'];
  const startHash = location.hash;
  let ready = false;    // пока false, адрес не трогаем
  let applying = false; // true, когда открываем раздел по адресу

  function setHash(hash) {
    if (!ready || applying || location.hash === hash) return;
    history.pushState(null, '', location.pathname + location.search + hash);
  }

  const originalSwitchTab = window.switchTab;
  window.switchTab = function (tab) {
    originalSwitchTab(tab);
    if (tab === 'newpost' && !auth.currentUser) return;
    if (tab === 'photos' && location.hash.startsWith('#post_')) return;
    if (TABS.includes(tab)) setHash(tab === 'main' ? '' : '#' + tab);
  };

  const originalOpenUserProfile = window.openUserProfile;
  window.openUserProfile = function (userId, name, avatar) {
    originalOpenUserProfile(userId, name, avatar);
    if (userId) setHash('#user_' + encodeURIComponent(userId));
  };

  function applyHash(hash) {
    applying = true;
    try {
      const profile = hash.match(/^#user_(.+)$/);
      if (profile) window.openUserProfile(decodeURIComponent(profile[1]), 'Пользователь', '');
      else if (TABS.includes(hash.slice(1))) window.switchTab(hash.slice(1));
      else if (!hash) window.switchTab('main');
    } finally {
      applying = false;
    }
  }

  window.addEventListener('popstate', () => applyHash(location.hash));

  let started = false;
  primaryAuth.onAuthStateChanged((user) => {
    const hero = document.getElementById('nxGuestHero');
    if (hero) hero.hidden = !!user;
    if (!user && nxFeedSubsOnly) nxSetFeedScope(false);
    if (started) return;
    started = true;
    // Ждём, пока обработаются вход и стартовая вкладка
    setTimeout(() => {
      if (startHash && !startHash.startsWith('#post_')) applyHash(startHash);
      ready = true;
    }, 300);
  });
})();

// Ширина бокового меню для декора в подвале (меняется при сворачивании меню)
function nxSyncSidebarWidth() {
  const side = parseFloat(getComputedStyle(document.body).paddingLeft) || 0;
  document.documentElement.style.setProperty('--nx-side', side + 'px');
}
window.addEventListener('resize', nxSyncSidebarWidth);
document.body.addEventListener('transitionend', nxSyncSidebarWidth);
new MutationObserver(() => { nxSyncSidebarWidth(); setTimeout(nxSyncSidebarWidth, 400); })
  .observe(document.body, { attributes: true, attributeFilter: ['class'] });
nxSyncSidebarWidth();

// ===================== ЛИЧНЫЕ ДАННЫЕ =====================
// Email, телефон и день рождения лежат в users/{uid}/private/data (читают только владелец и админ)
const NX_PRIVATE_FIELDS = ['email', 'phone', 'birthday'];

// Одной операцией записываем в закрытый документ и убираем из открытого
function nxSavePrivateData(uid, values) {
  const userRef = db.collection('users').doc(uid);
  const batch = db.batch();
  batch.set(userRef.collection('private').doc('data'), values, { merge: true });
  const removal = {};
  NX_PRIVATE_FIELDS.forEach(f => { removal[f] = firebase.firestore.FieldValue.delete(); });
  batch.update(userRef, removal);
  return batch.commit();
}

// При входе переносим старые открытые поля и возвращаем личные данные владельца
async function nxMovePrivateData(uid, publicData, authEmail) {
  try {
    const old = {};
    NX_PRIVATE_FIELDS.forEach(f => { if (publicData && f in publicData) old[f] = publicData[f]; });
    if (publicData && Object.keys(old).length) await nxSavePrivateData(uid, old);
    const ref = db.collection('users').doc(uid).collection('private').doc('data');
    const snap = await ref.get();
    const data = snap.exists ? snap.data() : {};
    if (authEmail && data.email !== authEmail) await ref.set({ email: authEmail }, { merge: true });
    return { ...old, ...data };
  } catch (err) {
    console.warn('private data:', err);
    return {};
  }
}

// Разовый перенос для всех пользователей (кнопка в админ-панели)
window.nxMigratePrivateData = async function () {
  if (!isAdmin() || !confirm('Перенести email, телефоны и даты рождения всех пользователей в закрытый раздел?')) return;
  let moved = 0, failed = 0;
  try {
    const snapshot = await db.collection('users').get();
    for (const doc of snapshot.docs) {
      const data = doc.data(), values = {};
      NX_PRIVATE_FIELDS.forEach(f => { if (f in data) values[f] = data[f]; });
      if (!Object.keys(values).length) continue;
      try { await nxSavePrivateData(doc.id, values); moved++; }
      catch (err) { failed++; console.error(doc.id, err); }
    }
    showToast(failed ? `Перенесено: ${moved}, ошибок: ${failed}. Проверьте правила Firestore.` : `Перенесено: ${moved}`);
  } catch (err) {
    showToast('Не удалось перенести данные: ' + err.message, 'error');
  }
};

function nxIsPinned(p) {
  if (!p.pinned) return false;
  const until = p.pinnedUntil && (p.pinnedUntil.toMillis ? p.pinnedUntil.toMillis() : Number(p.pinnedUntil));
  return !until || until > Date.now();
}

// Число комментариев запрашиваем один раз и только для карточек, попавших на экран
const nxCommentCounts = new Map();
const nxCardObserver = new IntersectionObserver(entries => entries.forEach(entry => {
  if (!entry.isIntersecting) return;
  nxCardObserver.unobserve(entry.target);
  const label = entry.target.querySelector('[data-comments]');
  const id = label.dataset.comments;
  if (!nxCommentCounts.has(id)) {
    nxCommentCounts.set(id, db.collection('messages').doc(id).collection('comments').get().then(s => s.size).catch(() => 0));
  }
  nxCommentCounts.get(id).then(n => { label.textContent = n; });
}), { rootMargin: '200px' });

function nxShowCommentCount(post, card) {
  nxCardObserver.observe(card);
}

// ===================== ПОРЦИИ, СЖАТИЕ, МОДЕРАЦИЯ, ЖЕСТЫ, ПОИСК =====================
var nxFeedShown = 20, nxFeedKey = '';

function nxLoadExtra(query) {
  return query.get().then(snapshot => {
    snapshot.forEach(doc => nxExtraPosts.set(doc.id, { id: doc.id, ...doc.data() }));
    if (snapshot.size) nxRefreshMessages();
  }).catch(err => console.warn('extra posts:', err));
}

// В профиле показываем все посты автора, а не только из последней порции
const nxOpenProfileBase = window.openUserProfile;
window.openUserProfile = function (userId, name, avatar) {
  nxOpenProfileBase(userId, name, avatar);
  if (userId) nxLoadExtra(db.collection('messages').where('userId', '==', userId));
};

// Уменьшаем картинку и сохраняем в WebP (или JPEG). null, если не получилось
async function nxCompressImage(file, maxSide) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let result = canvas.toDataURL('image/webp', 0.8);
    if (!result.startsWith('data:image/webp')) result = canvas.toDataURL('image/jpeg', 0.82);
    for (let q = 0.65; result.length > 400 * 1024 && q > 0.3; q -= 0.15) result = canvas.toDataURL('image/jpeg', q);
    return result;
  } catch (err) {
    console.warn('compress:', err);
    return null;
  }
}

window.nxHidePost = function (id, hide) {
  if (!isAdmin() || (hide && !confirm('Скрыть пост от всех, кроме админа?'))) return;
  db.collection('messages').doc(id).update({ hidden: hide }).then(() => {
    const extra = nxExtraPosts.get(id);
    if (extra) { extra.hidden = hide; nxRefreshMessages(); }
    showToast(hide ? 'Пост скрыт' : 'Пост снова виден');
  }).catch(err => showToast('Не получилось: ' + err.message, 'error'));
};

window.nxBanAuthor = function (userId) {
  if (!isAdmin()) return;
  db.collection('users').doc(userId).get()
    .then(doc => adminPermaBanUser(userId, null, doc.exists ? doc.data().telegramId : undefined))
    .catch(err => showToast('Не получилось: ' + err.message, 'error'));
};

// 13: свайп вверх/вниз по картинке или видео переключает посты
(function () {
  const box = document.getElementById('reelsContainer');
  if (!box) return;
  let start = null;
  box.addEventListener('touchstart', e => {
    start = e.touches.length === 1 && e.target.closest('.reel-media-col') ? [e.touches[0].clientX, e.touches[0].clientY] : null;
  }, { passive: true });
  box.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start[0], dy = e.changedTouches[0].clientY - start[1];
    start = null;
    if (Math.abs(dy) < 60 || Math.abs(dy) < Math.abs(dx) * 1.5) return;
    if (dy < 0) window.reelsGoNext(); else window.reelsGoPrev();
  }, { passive: true });
})();

// 11: стрелки и Enter в подсказках поиска
document.addEventListener('keydown', e => {
  const list = document.getElementById('smartSearchDropdown');
  if (!list || list.style.display === 'none' || !e.target.closest('.search-input')) return;
  const items = [...list.querySelectorAll('.smart-search-item')];
  if (!items.length) return;
  let index = items.findIndex(el => el.classList.contains('nx-active'));
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (index >= 0) items[index].classList.remove('nx-active');
    index = (index + (e.key === 'ArrowDown' ? 1 : index < 0 ? 0 : -1) + items.length) % items.length;
    items[index].classList.add('nx-active');
    items[index].scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter' && index >= 0) {
    e.preventDefault();
    items[index].click();
  }
});
