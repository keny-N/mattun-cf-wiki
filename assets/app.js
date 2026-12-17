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
