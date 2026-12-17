(function () {
  // Theme toggle
  const root = document.documentElement;
  const saved = localStorage.getItem('craftoria-theme');
  if (saved) root.setAttribute('data-theme', saved);

  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    const syncLabel = () => {
      const isLight = root.getAttribute('data-theme') === 'light';
      themeBtn.textContent = isLight ? '🌙 ダーク表示' : '☀️ ライト表示';
    };
    syncLabel();
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      localStorage.setItem('craftoria-theme', next);
      syncLabel();
    });
  }

  // Index page: mod search & category filter
  const modSearch = document.getElementById('mod-search');
  const modGrid = document.getElementById('mod-grid');
  const catChips = document.querySelectorAll('.cat-chip');
  const modCountEl = document.getElementById('mod-visible-count');

  if (modGrid) {
    let activeCat = 'ALL';
    const cards = Array.from(modGrid.querySelectorAll('.mod-card'));

    const applyModFilter = () => {
      const q = (modSearch ? modSearch.value : '').trim().toLowerCase();
      let visible = 0;
      for (const c of cards) {
        const cat = c.dataset.cat || '';
        const text = c.dataset.search || '';
        const okCat = activeCat === 'ALL' || (activeCat === 'HAS_PAGE' ? c.classList.contains('has-page') : cat === activeCat);
        const okQ = !q || text.includes(q);
        const show = okCat && okQ;
        c.style.display = show ? '' : 'none';
        if (show) visible++;
      }
      if (modCountEl) modCountEl.textContent = visible;
    };

    if (modSearch) modSearch.addEventListener('input', applyModFilter);
    catChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        catChips.forEach((x) => x.classList.remove('active'));
        chip.classList.add('active');
        activeCat = chip.dataset.cat;
        applyModFilter();
      });
    });
    applyModFilter();
  }

  // Mod detail page: recipe search & type filter
  const recipeSearch = document.getElementById('recipe-search');
  const recipeGrid = document.getElementById('recipe-grid');
  const typeChips = document.querySelectorAll('.type-chip');
  const recipeCountEl = document.getElementById('recipe-visible-count');

  if (recipeGrid) {
    let activeType = 'ALL';
    const rcards = Array.from(recipeGrid.querySelectorAll('.recipe-card'));

    const applyRecipeFilter = () => {
      const q = (recipeSearch ? recipeSearch.value : '').trim().toLowerCase();
      let visible = 0;
      for (const c of rcards) {
        const t = c.dataset.type || '';
        const text = c.dataset.search || '';
        const okT = activeType === 'ALL' || t === activeType;
        const okQ = !q || text.includes(q);
        const show = okT && okQ;
        c.style.display = show ? '' : 'none';
        if (show) visible++;
      }
      if (recipeCountEl) recipeCountEl.textContent = visible;
    };

    if (recipeSearch) recipeSearch.addEventListener('input', applyRecipeFilter);
    typeChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        typeChips.forEach((x) => x.classList.remove('active'));
        chip.classList.add('active');
        activeType = chip.dataset.type;
        applyRecipeFilter();
      });
    });
    applyRecipeFilter();
  }
})();

// Global Unified Search (MODs + Items) & Recipe Anchor Highlight
(function () {
  const esc = (s) =>
    String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const input = document.getElementById('global-search');
  const panel = document.getElementById('global-search-results');

  if (input && panel) {
    const renderResults = () => {
      const q = input.value.trim().toLowerCase();
      if (!q) {
        panel.hidden = true;
        panel.innerHTML = '';
        return;
      }
      const data = window.CRAFTORIA_SEARCH_INDEX;
      if (!data) {
        panel.hidden = false;
        panel.innerHTML = '<div class="gs-empty">検索インデックスを読み込み中です…</div>';
        return;
      }

      const terms = q.split(/\s+/).filter(Boolean);
      const matchAll = (hay) => terms.every((t) => hay.includes(t));

      // MOD検索（最大8件）
      const modHits = [];
      for (const m of data.mods) {
        const hay = `${m[0]} ${m[1]} ${m[2]} ${m[3]}`.toLowerCase();
        if (matchAll(hay)) {
          modHits.push(m);
          if (modHits.length >= 8) break;
        }
      }

      // アイテム・レシピ検索（最大18件）
      const itemHits = [];
      for (const it of data.items) {
        const hay = `${it[0]} ${it[1]} ${it[2]} ${it[5]}`.toLowerCase();
        if (matchAll(hay)) {
          itemHits.push(it);
          if (itemHits.length >= 18) break;
        }
      }

      if (!modHits.length && !itemHits.length) {
        panel.hidden = false;
        panel.innerHTML = `<div class="gs-empty">「${esc(input.value)}」に一致するMOD・アイテムが見つかりませんでした</div>`;
        return;
      }

      let html = '';
      if (modHits.length) {
        html += `<div class="gs-group-title">📦 MOD (${modHits.length}件表示)</div>`;
        for (const m of modHits) {
          html += `
            <a class="gs-item" href="${esc(m[4])}">
              <span class="badge">MOD</span>
              <div class="gs-item-main">
                <div class="gs-item-title">${esc(m[0])}</div>
                <div class="gs-item-sub">${esc(m[2])} — ${esc(m[3])}</div>
              </div>
              <span style="color:var(--accent);font-size:0.8rem;">開く →</span>
            </a>`;
        }
      }

      if (itemHits.length) {
        html += `<div class="gs-group-title">🛠️ アイテム・レシピ (${itemHits.length}件表示 — クリックで該当レシピへ移動)</div>`;
        for (const it of itemHits) {
          const iconHtml = it[4]
            ? `<img class="mc-icon-sm" src="${esc(it[4])}" alt="" loading="lazy">`
            : '<span class="badge badge-green">ITEM</span>';
          html += `
            <a class="gs-item" href="${esc(it[3])}">
              ${iconHtml}
              <div class="gs-item-main">
                <div class="gs-item-title">${esc(it[0])}</div>
                <div class="gs-item-sub">${esc(it[2])} / ${esc(it[5])}</div>
              </div>
              <span class="badge badge-muted">${esc(it[2])}</span>
            </a>`;
        }
      }

      panel.innerHTML = html;
      panel.hidden = false;
    };

    input.addEventListener('input', renderResults);
    input.addEventListener('focus', () => {
      if (input.value.trim()) renderResults();
    });
    document.addEventListener('click', (e) => {
      if (!panel.contains(e.target) && e.target !== input) {
        panel.hidden = true;
      }
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        panel.hidden = true;
        input.blur();
      }
    });
  }

  // MODページ：URLハッシュ（#recipe-...）で遷移した該当レシピをハイライト＆スクロール
  const highlightTarget = () => {
    const hash = window.location.hash;
    if (!hash || !hash.startsWith('#recipe-')) return;
    const el = document.getElementById(hash.slice(1));
    if (!el) return;
    document.querySelectorAll('.recipe-card.target-highlight').forEach((x) => x.classList.remove('target-highlight'));
    el.classList.add('target-highlight');
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  window.addEventListener('hashchange', highlightTarget);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', highlightTarget);
  } else {
    highlightTarget();
  }
})();
