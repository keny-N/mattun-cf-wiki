(function () {
  // 共通ユーティリティ公開
  const esc = (s) =>
    String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const debounce = (fn, ms) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    };
  };

  const matchAndTerms = (haystack, query) => {
    const terms = (query || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return true;
    return terms.every((t) => haystack.includes(t));
  };

  window.CraftoriaUtils = { esc, debounce, matchAndTerms };

  // 安全な localStorage アクセス & テーマ切替
  const root = document.documentElement;
  const safeGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

  const saved = safeGet('craftoria-theme');
  if (saved) {
    root.setAttribute('data-theme', saved);
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    root.setAttribute('data-theme', 'light');
  }

  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    const syncLabel = () => {
      const isLight = root.getAttribute('data-theme') === 'light';
      themeBtn.textContent = isLight ? '🌙 ダーク' : '☀️ ライト';
      themeBtn.setAttribute('aria-pressed', String(isLight));
      themeBtn.setAttribute('aria-label', isLight ? 'ダーク表示に切り替え' : 'ライト表示に切り替え');
    };
    syncLabel();
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      safeSet('craftoria-theme', next);
      syncLabel();
    });
  }

  // 全ページ共通「↑ トップへ戻る」フローティングボタン
  const topBtn = document.createElement('button');
  topBtn.type = 'button';
  topBtn.className = 'back-to-top';
  topBtn.setAttribute('aria-label', 'ページの先頭へ戻る');
  topBtn.textContent = '↑ トップへ';
  document.body.appendChild(topBtn);

  const toggleTopBtn = () => {
    topBtn.classList.toggle('visible', window.scrollY > 360);
  };
  window.addEventListener('scroll', toggleTopBtn, { passive: true });
  topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  toggleTopBtn();

  // 0件時メッセージ＋リセット生成ヘルパー
  const ensureEmptyEl = (grid, onReset) => {
    let el = grid.querySelector('.js-empty-filter');
    if (!el) {
      el = document.createElement('div');
      el.className = 'empty-state js-empty-filter';
      el.hidden = true;
      el.innerHTML = '<p style="margin:0 0 0.7rem;">条件に一致する項目が見つかりませんでした。</p><button type="button" class="btn">検索・フィルタをリセット</button>';
      el.querySelector('button').addEventListener('click', onReset);
      grid.appendChild(el);
    }
    return el;
  };

  // Index / Useful ページ：MOD検索＆カテゴリフィルタ（AND検索＋デバウンス＋0件リセット）
  const modSearch = document.getElementById('mod-search');
  const modGrid = document.getElementById('mod-grid');
  const catChips = document.querySelectorAll('.cat-chip');
  const modCountEl = document.getElementById('mod-visible-count');

  if (modGrid) {
    let activeCat = 'ALL';
    const cards = Array.from(modGrid.querySelectorAll('.mod-card'));

    const resetModFilter = () => {
      activeCat = 'ALL';
      if (modSearch) modSearch.value = '';
      catChips.forEach((x) => {
        const isAll = x.dataset.cat === 'ALL';
        x.classList.toggle('active', isAll);
        x.setAttribute('aria-pressed', String(isAll));
      });
      applyModFilter();
    };
    const emptyEl = ensureEmptyEl(modGrid, resetModFilter);

    const applyModFilter = () => {
      const q = modSearch ? modSearch.value : '';
      let visible = 0;
      for (const c of cards) {
        const cat = c.dataset.cat || '';
        const text = c.dataset.search || '';
        let okCat = activeCat === 'ALL' || cat === activeCat;
        if (activeCat === 'HAS_GUIDE') okCat = c.dataset.guide === '1';
        if (activeCat === 'HAS_RECIPES') okCat = Number(c.dataset.recipes || '0') > 0;
        const okQ = matchAndTerms(text, q);
        const show = okCat && okQ;
        c.style.display = show ? '' : 'none';
        if (show) visible++;
      }
      if (modCountEl) modCountEl.textContent = visible;
      emptyEl.hidden = visible > 0;
    };

    if (modSearch) modSearch.addEventListener('input', debounce(applyModFilter, 100));
    catChips.forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.classList.contains('active')));
      chip.addEventListener('click', () => {
        catChips.forEach((x) => {
          x.classList.remove('active');
          x.setAttribute('aria-pressed', 'false');
        });
        chip.classList.add('active');
        chip.setAttribute('aria-pressed', 'true');
        activeCat = chip.dataset.cat;
        applyModFilter();
      });
    });
    applyModFilter();
  }

  // MOD詳細ページ：レシピ検索＆種別フィルタ（AND検索＋デバウンス＋0件リセット）
  const recipeSearch = document.getElementById('recipe-search');
  const recipeGrid = document.getElementById('recipe-grid');
  const typeChips = document.querySelectorAll('.type-chip');
  const recipeCountEl = document.getElementById('recipe-visible-count');
  let resetRecipeFilterFn = null;

  if (recipeGrid) {
    let activeType = 'ALL';
    const rcards = Array.from(recipeGrid.querySelectorAll('.recipe-card'));

    const resetRecipeFilter = () => {
      activeType = 'ALL';
      if (recipeSearch) recipeSearch.value = '';
      typeChips.forEach((x) => {
        const isAll = x.dataset.type === 'ALL';
        x.classList.toggle('active', isAll);
        x.setAttribute('aria-pressed', String(isAll));
      });
      applyRecipeFilter();
    };
    resetRecipeFilterFn = resetRecipeFilter;
    const emptyEl = ensureEmptyEl(recipeGrid, resetRecipeFilter);

    const applyRecipeFilter = () => {
      const q = recipeSearch ? recipeSearch.value : '';
      let visible = 0;
      for (const c of rcards) {
        const t = c.dataset.type || '';
        const text = c.dataset.search || '';
        const okT = activeType === 'ALL' || t === activeType;
        const okQ = matchAndTerms(text, q);
        const show = okT && okQ;
        c.style.display = show ? '' : 'none';
        if (show) visible++;
      }
      if (recipeCountEl) recipeCountEl.textContent = visible;
      emptyEl.hidden = visible > 0;
    };

    if (recipeSearch) recipeSearch.addEventListener('input', debounce(applyRecipeFilter, 100));
    typeChips.forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.classList.contains('active')));
      chip.addEventListener('click', () => {
        typeChips.forEach((x) => {
          x.classList.remove('active');
          x.setAttribute('aria-pressed', 'false');
        });
        chip.classList.add('active');
        chip.setAttribute('aria-pressed', 'true');
        activeType = chip.dataset.type;
        applyRecipeFilter();
      });
    });
    applyRecipeFilter();
  }

  // TOPページ：統合グローバル検索（↑↓Enterキーボード操作・Ctrl+K / '/'・総ヒット数表示）
  const gInput = document.getElementById('global-search');
  const gPanel = document.getElementById('global-search-results');

  if (gInput && gPanel) {
    let activeIdx = -1;

    const getLinks = () => Array.from(gPanel.querySelectorAll('.gs-item'));
    const syncActive = () => {
      const links = getLinks();
      links.forEach((el, i) => {
        const isAct = i === activeIdx;
        el.classList.toggle('kb-active', isAct);
        el.setAttribute('aria-selected', isAct ? 'true' : 'false');
      });
      if (activeIdx >= 0 && links[activeIdx]) {
        gInput.setAttribute('aria-activedescendant', links[activeIdx].id || '');
        links[activeIdx].scrollIntoView({ block: 'nearest' });
      } else {
        gInput.removeAttribute('aria-activedescendant');
      }
    };

    const closePanel = () => {
      gPanel.hidden = true;
      gInput.setAttribute('aria-expanded', 'false');
      gInput.removeAttribute('aria-activedescendant');
      activeIdx = -1;
    };

    gPanel.setAttribute('role', 'listbox');

    const renderResults = () => {
      const rawQ = gInput.value.trim();
      const q = rawQ.toLowerCase();
      if (!q) {
        gPanel.innerHTML = '';
        closePanel();
        return;
      }
      const data = window.CRAFTORIA_SEARCH_INDEX;
      if (!data) {
        gPanel.hidden = false;
        gInput.setAttribute('aria-expanded', 'true');
        gPanel.innerHTML = '<div class="gs-empty">検索インデックスを読み込み中です…</div>';
        return;
      }

      const isTagQuery = rawQ.startsWith('#') || rawQ.startsWith('@');
      const tagHref = rawQ.startsWith('@')
        ? `tags.html?q=${encodeURIComponent(rawQ)}#mod`
        : `tags.html?q=${encodeURIComponent(rawQ)}#item`;

      const modHits = [];
      let totalModHits = 0;
      for (const m of data.mods) {
        const hay = `${m[0]} ${m[1]} ${m[2]} ${m[3]}`.toLowerCase();
        if (matchAndTerms(hay, q)) {
          totalModHits++;
          if (modHits.length < 8) modHits.push(m);
        }
      }

      const itemHits = [];
      let totalItemHits = 0;
      for (const it of data.items) {
        const hay = `${it[0]} ${it[1]} ${it[2]} ${it[5]}`.toLowerCase();
        if (matchAndTerms(hay, q)) {
          totalItemHits++;
          if (itemHits.length < 18) itemHits.push(it);
        }
      }

      activeIdx = -1;
      gPanel.hidden = false;
      gInput.setAttribute('aria-expanded', 'true');
      gInput.removeAttribute('aria-activedescendant');

      let html = '';
      let optIdx = 0;
      if (isTagQuery) {
        html += `<div class="gs-group-title">🏷️ タグ辞典で検索</div>`;
        html += `
          <a id="gs-opt-${optIdx++}" role="option" aria-selected="false" class="gs-item" href="${esc(tagHref)}">
            <span class="badge badge-purple">TAG</span>
            <div class="gs-item-main">
              <div class="gs-item-title">「${esc(rawQ)}」をタグ一覧ページで検索</div>
              <div class="gs-item-sub">MODタグ（@）・アイテムタグ（#）一覧へ移動してコピー</div>
            </div>
            <span style="color:var(--accent);font-size:0.8rem;">開く →</span>
          </a>`;
      }

      if (!totalModHits && !totalItemHits && !isTagQuery) {
        gPanel.innerHTML = `
          <div class="gs-empty">「${esc(rawQ)}」に一致するMOD・アイテムが見つかりませんでした</div>
          <a id="gs-opt-0" role="option" aria-selected="false" class="gs-item" href="${esc(tagHref)}">
            <span class="badge badge-purple">TAG</span>
            <div class="gs-item-main">
              <div class="gs-item-title">「${esc(rawQ)}」をタグ一覧（# / @）で探す</div>
              <div class="gs-item-sub">アイテムタグ・MODタグ辞典で検索</div>
            </div>
            <span style="color:var(--accent);font-size:0.8rem;">開く →</span>
          </a>`;
        return;
      }

      if (modHits.length) {
        html += `<div class="gs-group-title">📦 MOD（全 ${totalModHits} 件中 ${modHits.length} 件表示）</div>`;
        for (const m of modHits) {
          html += `
            <a id="gs-opt-${optIdx++}" role="option" aria-selected="false" class="gs-item" href="${esc(m[4])}">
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
        html += `<div class="gs-group-title">🛠️ アイテム・レシピ・宝石（全 ${totalItemHits} 件中 ${itemHits.length} 件表示）</div>`;
        for (const it of itemHits) {
          const iconHtml = it[4]
            ? `<img class="mc-icon-sm" src="${esc(it[4])}" alt="" loading="lazy">`
            : '<span class="badge badge-green">ITEM</span>';
          html += `
            <a id="gs-opt-${optIdx++}" role="option" aria-selected="false" class="gs-item" href="${esc(it[3])}">
              ${iconHtml}
              <div class="gs-item-main">
                <div class="gs-item-title">${esc(it[0])}</div>
                <div class="gs-item-sub">${esc(it[2])} / ${esc(it[5])}</div>
              </div>
              <span class="badge badge-muted">${esc(it[2])}</span>
            </a>`;
        }
      }

      gPanel.innerHTML = html;
    };

    gInput.addEventListener('input', debounce(renderResults, 100));
    gInput.addEventListener('focus', () => { if (gInput.value.trim()) renderResults(); });
    gInput.addEventListener('keydown', (e) => {
      const links = getLinks();
      if (e.key === 'Escape') {
        closePanel();
        gInput.blur();
      } else if (e.key === 'ArrowDown' && links.length) {
        e.preventDefault();
        activeIdx = (activeIdx + 1) % links.length;
        syncActive();
      } else if (e.key === 'ArrowUp' && links.length) {
        e.preventDefault();
        activeIdx = (activeIdx - 1 + links.length) % links.length;
        syncActive();
      } else if (e.key === 'Enter' && activeIdx >= 0 && links[activeIdx]) {
        e.preventDefault();
        window.location.href = links[activeIdx].getAttribute('href');
      }
    });

    document.addEventListener('click', (e) => {
      if (!gPanel.contains(e.target) && e.target !== gInput) closePanel();
    });

    // Ctrl+K または '/' で統合検索に即フォーカス
    document.addEventListener('keydown', (e) => {
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        gInput.focus();
        gInput.select();
      } else if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        gInput.focus();
      }
    });
  }

  // URLハッシュ遷移時のハイライト＆スクロール（#recipe- / #role- / #item- / #gem- / #tr- 全対応）
  const highlightTarget = () => {
    const hash = window.location.hash;
    const valid = ['#recipe-', '#role-', '#item-', '#gem-', '#tr-'].some((p) => hash && hash.startsWith(p));
    if (!valid) return;
    const el = document.getElementById(hash.slice(1));
    if (!el) return;
    if (hash.startsWith('#recipe-') && el.style.display === 'none' && resetRecipeFilterFn) {
      resetRecipeFilterFn();
    }
    if ((hash.startsWith('#gem-') || hash.startsWith('#tr-')) && el.style.display === 'none' && window.CraftoriaResetTreasureFilter) {
      window.CraftoriaResetTreasureFilter();
    }
    const det = el.querySelector('details');
    if (det) det.open = true;
    document.querySelectorAll('.target-highlight').forEach((x) => x.classList.remove('target-highlight'));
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

// レシピ内のアイテムクリックで入手方法ポップアップ＆レシピジャンプ
(function () {
  const esc = (window.CraftoriaUtils && window.CraftoriaUtils.esc) || ((s) => String(s || ''));

  const createModal = () => {
    const backdrop = document.createElement('div');
    backdrop.className = 'obtain-backdrop';
    backdrop.hidden = true;
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'obtain-modal-title');
    backdrop.innerHTML = '<div class="obtain-modal"></div>';
    document.body.appendChild(backdrop);

    let lastFocused = null;
    const close = () => {
      backdrop.hidden = true;
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
      lastFocused = null;
    };
    const open = () => {
      lastFocused = document.activeElement;
      backdrop.hidden = false;
      const closeBtn = backdrop.querySelector('#obtain-close-btn');
      if (closeBtn) closeBtn.focus();
    };
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
    document.addEventListener('keydown', (e) => {
      if (backdrop.hidden) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Tab') {
        const focusables = backdrop.querySelectorAll('button, [href], input, [tabindex]:not([tabindex="-1"])');
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    return { backdrop, modal: backdrop.querySelector('.obtain-modal'), close, open };
  };

  const initRecipeLinks = () => {
    const recipeMap = window.CRAFTORIA_RECIPE_LINKS || {};
    const obtainMap = window.CRAFTORIA_ITEM_OBTAIN || {};
    if (!Object.keys(recipeMap).length && !Object.keys(obtainMap).length) return;

    const isInModsDir = window.location.pathname.includes('/mods/');
    const prefix = isInModsDir ? '../' : '';
    const currentFile = window.location.pathname.split('/').pop();
    const ui = createModal();

    const openObtainModal = (itemId, label, iconSrc, recipeTarget) => {
      const info = obtainMap[itemId] || {};
      const imgHtml = iconSrc ? `<img class="mc-icon" src="${esc(iconSrc)}" alt="">` : '';
      let bodyHtml = '';

      if (info.desc) {
        bodyHtml += `<div class="obtain-section"><div class="obtain-section-title">📖 アイテム説明・効果</div><div>${esc(info.desc)}</div></div>`;
      }
      if (info.tip) {
        bodyHtml += `<div class="obtain-section"><div class="obtain-section-title">📍 入手方法・集め方</div><div>${esc(info.tip)}</div></div>`;
      }
      if (info.blocks && info.blocks.length) {
        bodyHtml += `<div class="obtain-section"><div class="obtain-section-title">⛏️ 採掘・ブロック破壊</div><div class="obtain-tags">${info.blocks.map((b) => `<span class="badge">${esc(b)}</span>`).join('')}</div></div>`;
      }
      if (info.mobs && info.mobs.length) {
        bodyHtml += `<div class="obtain-section"><div class="obtain-section-title">⚔️ モブドロップ</div><div class="obtain-tags">${info.mobs.map((m) => `<span class="badge badge-orange">${esc(m)}</span>`).join('')}</div></div>`;
      }
      if (info.chests && info.chests.length) {
        bodyHtml += `<div class="obtain-section"><div class="obtain-section-title">🧰 ダンジョン・宝箱</div><div class="obtain-tags">${info.chests.map((c) => `<span class="badge badge-amber">${esc(c)}</span>`).join('')}</div></div>`;
      }
      if (!bodyHtml) {
        bodyHtml = '<div class="obtain-section">クラフト・加工レシピから入手できます。下のボタンからレシピを確認してください。</div>';
      }

      let recipeBtnHtml = '';
      if (recipeTarget) {
        recipeBtnHtml = `<button type="button" class="btn btn-primary" id="obtain-go-recipe">🛠️ クラフトレシピを見る →</button>`;
      }

      ui.modal.innerHTML = `
        <div class="obtain-head">
          <div class="obtain-head-left">
            ${imgHtml}
            <div style="min-width:0;">
              <h3 id="obtain-modal-title" class="obtain-title">${esc(label)}</h3>
              <div class="obtain-id">${esc(itemId)}</div>
            </div>
          </div>
          <button type="button" class="btn" id="obtain-close-btn" aria-label="閉じる">✕</button>
        </div>
        ${bodyHtml}
        <div class="obtain-actions">
          ${recipeBtnHtml}
          <button type="button" class="btn" id="obtain-close-btn2">閉じる</button>
        </div>`;

      ui.modal.querySelector('#obtain-close-btn').addEventListener('click', ui.close);
      ui.modal.querySelector('#obtain-close-btn2').addEventListener('click', ui.close);
      const goBtn = ui.modal.querySelector('#obtain-go-recipe');
      if (goBtn && recipeTarget) {
        goBtn.addEventListener('click', () => {
          ui.close();
          const [pathPart, hashPart] = recipeTarget.split('#');
          const targetFile = pathPart.split('/').pop();
          if (targetFile === currentFile && hashPart) {
            window.location.hash = '#' + hashPart;
          } else {
            window.location.href = prefix + recipeTarget;
          }
        });
      }
      ui.open();
    };

    document.querySelectorAll('.slot[data-item-id], .item-pill[data-item-id]').forEach((el) => {
      const id = el.dataset.itemId;
      if (!id) return;
      const targetRel = recipeMap[id] || '';
      const hasObtain = Boolean(obtainMap[id]);

      // 自分自身の出力スロットは、入手方法がある場合だけクリック可能
      const parentCard = el.closest('.recipe-card');
      const [pathPart, hashPart] = targetRel ? targetRel.split('#') : ['', ''];
      const targetFile = pathPart ? pathPart.split('/').pop() : '';
      const isSelfRecipe = Boolean(parentCard && hashPart && parentCard.id === hashPart && targetFile === currentFile);
      const effectiveRecipe = isSelfRecipe ? '' : targetRel;

      if (!effectiveRecipe && !hasObtain) return;

      el.classList.add('is-clickable');
      if (!effectiveRecipe && hasObtain) el.classList.add('is-obtain');
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      const prevTitle = el.getAttribute('title') || '';
      const hint = hasObtain && effectiveRecipe ? 'クリックで入手方法・レシピを表示' : (hasObtain ? 'クリックで入手方法を表示' : 'クリックでレシピへ移動');
      el.setAttribute('title', `${prevTitle} — ${hint}`);

      const go = () => {
        if (hasObtain) {
          const lblEl = el.querySelector('.slot-label') || el.querySelector('span:last-child');
          const label = lblEl ? lblEl.textContent.trim() : id;
          const imgEl = el.querySelector('img');
          const iconSrc = imgEl ? imgEl.getAttribute('src') : '';
          openObtainModal(id, label, iconSrc, effectiveRecipe);
        } else if (effectiveRecipe) {
          if (targetFile === currentFile && hashPart) {
            window.location.hash = '#' + hashPart;
          } else {
            window.location.href = prefix + effectiveRecipe;
          }
        }
      };
      el.addEventListener('click', go);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          go();
        }
      });
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRecipeLinks);
  } else {
    initRecipeLinks();
  }
})();
