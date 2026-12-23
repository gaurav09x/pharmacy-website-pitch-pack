(() => {
  const rows = Array.from(document.querySelectorAll('#stock-rows tr[data-status]'));
  const emptyRow = document.getElementById('empty-row');
  const queryInput = document.getElementById('stock-query');
  const searchForm = document.getElementById('stock-search');
  const filterButtons = Array.from(document.querySelectorAll('.filter'));
  const countEl = document.getElementById('results-count');
  const showMore = document.getElementById('show-more');
  const searchHelp = document.getElementById('search-help');
  const clearSearch = document.getElementById('clear-search');
  const registerSection = document.getElementById('register');
  const PER_PAGE = 8;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const STATUS_NAMES = { in: 'in stock', low: 'low stock', out: 'out of stock' };
  let activeStatus = 'all';
  let showAll = false;

  function scrollToRegister() {
    registerSection.scrollIntoView({
      behavior: reducedMotion.matches ? 'auto' : 'smooth',
      block: 'start'
    });
  }

  function setFilter(status) {
    activeStatus = status;
    filterButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.filter === status));
    });
  }

  function matchesQuery(row, query) {
    if (!query) return true;
    const haystack = row.dataset.name || '';
    return query.split(/\s+/).every((part) => haystack.includes(part));
  }

  function update() {
    const rawQuery = queryInput.value.trim();
    const query = rawQuery.toLowerCase();
    const narrowed = Boolean(query) || activeStatus !== 'all';
    const filtered = rows.filter((row) => {
      const statusMatch = activeStatus === 'all' || row.dataset.status === activeStatus;
      return statusMatch && matchesQuery(row, query);
    });
    const limit = narrowed || showAll ? filtered.length : Math.min(PER_PAGE, filtered.length);
    let shown = 0;

    rows.forEach((row) => { row.hidden = true; });
    filtered.forEach((row, index) => {
      if (index < limit) {
        row.hidden = false;
        shown += 1;
      }
    });

    emptyRow.hidden = filtered.length !== 0;
    showMore.hidden = !(filtered.length > PER_PAGE && !narrowed);
    showMore.textContent = showAll ? 'Show fewer medicines' : `Show all ${filtered.length} medicines`;

    if (filtered.length === 0) {
      countEl.textContent = 'No medicines match';
    } else {
      countEl.textContent = `Showing ${shown} of ${filtered.length} ${filtered.length === 1 ? 'medicine' : 'medicines'}`;
    }

    if (!rawQuery && activeStatus === 'all') {
      searchHelp.textContent = `${rows.length} demo medicines in this register.`;
    } else {
      const parts = [];
      if (rawQuery) parts.push(`for “${rawQuery}”`);
      if (activeStatus !== 'all') parts.push(`marked ${STATUS_NAMES[activeStatus]}`);
      searchHelp.textContent = `${filtered.length} ${filtered.length === 1 ? 'medicine' : 'medicines'} found ${parts.join(', ')}.`;
    }
  }

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      setFilter(button.dataset.filter);
      update();
    });
  });

  queryInput.addEventListener('input', update);

  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    update();
    scrollToRegister();
  });

  document.querySelectorAll('[data-quick]').forEach((button) => {
    button.addEventListener('click', () => {
      setFilter('all');
      showAll = false;
      queryInput.value = button.dataset.quick;
      update();
      scrollToRegister();
    });
  });

  showMore.addEventListener('click', () => {
    showAll = !showAll;
    update();
  });

  clearSearch.addEventListener('click', () => {
    queryInput.value = '';
    showAll = false;
    setFilter('all');
    update();
    queryInput.focus();
  });

  /* Pitch sheet */
  const dialog = document.getElementById('pitch-sheet');
  const openPitch = () => {
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
      const closeButton = dialog.querySelector('[data-close-pitch]');
      if (closeButton) closeButton.focus();
    } else {
      dialog.setAttribute('open', '');
    }
    document.documentElement.classList.add('dialog-open');
  };
  const closePitch = () => {
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
    document.documentElement.classList.remove('dialog-open');
  };

  document.querySelectorAll('[data-open-pitch]').forEach((button) => {
    button.addEventListener('click', openPitch);
  });
  document.querySelectorAll('[data-close-pitch]').forEach((button) => {
    button.addEventListener('click', closePitch);
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closePitch();
  });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('dialog-open');
  });

  /* Clipboard with a fallback for local files */
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        /* fall through to the selection fallback */
      }
    }
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, area.value.length);
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (error) {
      ok = false;
    }
    area.remove();
    return ok;
  }

  const copyPilot = document.getElementById('copy-pilot');
  const copyStatus = document.getElementById('copy-status');
  const defaultPilotStatus = copyStatus.textContent;
  const defaultPilotLabel = copyPilot.textContent;
  const pilotText = 'Hello, I saw the Awadh Care pharmacy website demo. I want to start a 3-month done-for-you pilot for my pharmacy in [city]. Please send the setup checklist and next steps.';

  copyPilot.addEventListener('click', async () => {
    const ok = await copyText(pilotText);
    if (ok) {
      copyPilot.textContent = 'Copied. Paste it in WhatsApp';
      copyStatus.textContent = 'Pilot request copied. Replace [city] before you send it.';
    } else {
      copyStatus.textContent = 'Could not copy. Select the text in the message and copy it.';
    }
    window.setTimeout(() => {
      copyPilot.textContent = defaultPilotLabel;
      copyStatus.textContent = defaultPilotStatus;
    }, 4500);
  });

  /* Print only the counter poster */
  const printPoster = document.getElementById('print-poster');
  printPoster.addEventListener('click', () => {
    document.body.classList.add('print-poster');
    window.addEventListener('afterprint', () => {
      document.body.classList.remove('print-poster');
    }, { once: true });
    window.print();
  });

  update();
})();
