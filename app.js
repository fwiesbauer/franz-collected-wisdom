// ============================================
// THEME
// ============================================
(function(){
  const t = document.querySelector('[data-theme-toggle]');
  const r = document.documentElement;
  let d = matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light';
  r.setAttribute('data-theme', d);
  updateToggleIcon();
  
  t && t.addEventListener('click', () => {
    d = d === 'dark' ? 'light' : 'dark';
    r.setAttribute('data-theme', d);
    t.setAttribute('aria-label', 'Switch to ' + (d === 'dark' ? 'light' : 'dark') + ' mode');
    updateToggleIcon();
  });
  
  function updateToggleIcon() {
    if (!t) return;
    t.innerHTML = d === 'dark'
      ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
      : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  }
})();

// ============================================
// HEADER SCROLL BEHAVIOR
// ============================================
const header = document.getElementById('siteHeader');
let lastScroll = 0;
window.addEventListener('scroll', () => {
  const y = window.scrollY;
  header.classList.toggle('scrolled', y > 20);
  lastScroll = y;
}, { passive: true });

// ============================================
// STATE
// ============================================
const allTopics = [...new Set(WISDOM_DATA.map(d => d.topic))].sort();
let activeFilter = 'All';
let searchQuery = '';
let currentModalIndex = -1;
let filteredData = [...WISDOM_DATA];

// ============================================
// STATS (animate count-up)
// ============================================
function animateCounter(el, target) {
  let current = 0;
  const step = Math.max(1, Math.floor(target / 30));
  const interval = setInterval(() => {
    current += step;
    if (current >= target) {
      current = target;
      clearInterval(interval);
    }
    el.textContent = current;
  }, 25);
}

// Count unique authors
const uniqueAuthors = new Set();
WISDOM_DATA.forEach(d => {
  if (d.author) uniqueAuthors.add(d.author);
});

setTimeout(() => {
  animateCounter(document.getElementById('statTotal'), WISDOM_DATA.length);
  animateCounter(document.getElementById('statTopics'), allTopics.length);
  animateCounter(document.getElementById('statSources'), uniqueAuthors.size);
}, 200);

// ============================================
// SPOTLIGHT (random wisdom reveal)
// ============================================
const spotlightText = document.getElementById('spotlightText');
const spotlightAuthor = document.getElementById('spotlightAuthor');
const spotlightTopic = document.getElementById('spotlightTopic');
const revealBtn = document.getElementById('revealBtn');
let spotlightHistory = [];
let spotlightIndex = -1;

function showRandomWisdom() {
  const textEl = spotlightText;
  textEl.classList.add('fading');
  
  setTimeout(() => {
    let idx;
    do {
      idx = Math.floor(Math.random() * WISDOM_DATA.length);
    } while (spotlightHistory.length < WISDOM_DATA.length && spotlightHistory.includes(idx));
    
    spotlightHistory.push(idx);
    spotlightIndex = idx;
    const item = WISDOM_DATA[idx];
    
    textEl.textContent = item.content;
    spotlightAuthor.textContent = item.author ? '— ' + item.author : '';
    spotlightTopic.textContent = item.topic;
    textEl.classList.remove('fading');
  }, 350);
}

revealBtn.addEventListener('click', showRandomWisdom);
showRandomWisdom();

// ============================================
// FILTERS
// ============================================
const filterBar = document.getElementById('filterBar');
const topicEmoji = {
  'Self-Knowledge': '🪞',
  'How to Spend a Life': '⏳',
  'Happiness': '☀️',
  'Relationships': '🤝',
  'Resilience': '🪨',
  'Work & Career': '⚡',
  'Learning': '📖',
  'Persuasion & Truth': '💬',
  'Wealth & Value': '💎',
  'Habits & Discipline': '🔁',
  'Practical Wisdom': '🧭',
};

function renderFilters() {
  let html = '<button class="filter-chip active" data-filter="All">All</button>';
  allTopics.forEach(topic => {
    html += `<button class="filter-chip" data-filter="${topic}">${topic}</button>`;
  });
  filterBar.innerHTML = html;
  
  filterBar.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      activeFilter = chip.dataset.filter;
      filterBar.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      applyFilters();
    });
  });
}

renderFilters();

// ============================================
// SEARCH
// ============================================
const searchInput = document.getElementById('searchInput');
let searchTimeout;

searchInput.addEventListener('input', () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    searchQuery = searchInput.value.trim().toLowerCase();
    applyFilters();
  }, 200);
});

// ============================================
// GRID RENDERING
// ============================================
const wisdomGrid = document.getElementById('wisdomGrid');
const emptyState = document.getElementById('emptyState');
const resultCount = document.getElementById('resultCount');

function applyFilters() {
  filteredData = WISDOM_DATA.filter(item => {
    const matchesTopic = activeFilter === 'All' || item.topic === activeFilter;
    const matchesSearch = !searchQuery || 
      item.content.toLowerCase().includes(searchQuery) ||
      item.tags.some(t => t.toLowerCase().includes(searchQuery)) ||
      item.topic.toLowerCase().includes(searchQuery) ||
      (item.author && item.author.toLowerCase().includes(searchQuery)) ||
      (item.source && item.source.toLowerCase().includes(searchQuery));
    return matchesTopic && matchesSearch;
  });
  
  renderGrid();
}

function renderGrid() {
  if (filteredData.length === 0) {
    wisdomGrid.innerHTML = '';
    emptyState.style.display = 'block';
    resultCount.textContent = '';
    return;
  }
  
  emptyState.style.display = 'none';
  
  const total = WISDOM_DATA.length;
  const showing = filteredData.length;
  if (activeFilter !== 'All' || searchQuery) {
    resultCount.textContent = `Showing ${showing} of ${total} nuggets`;
  } else {
    resultCount.textContent = '';
  }
  
  // Shuffle for discovery if no search
  let displayData = [...filteredData];
  if (!searchQuery && activeFilter === 'All') {
    // Keep the original mixed order — it's already varied
  }
  
  let html = '';
  displayData.forEach((item, i) => {
    const needsClamp = item.content.length > 200;
    const tagsHtml = item.tags.length > 0 
      ? item.tags.map(t => `<span class="card-tag">${t}</span>`).join('') 
      : '';
    
    const authorHtml = item.author ? `<div class="card-author">— ${escapeHtml(item.author)}</div>` : '';
    const sourceHtml = item.source ? `<div class="card-source">${escapeHtml(item.source)}</div>` : '';
    
    html += `
      <div class="wisdom-card" data-index="${WISDOM_DATA.indexOf(item)}" tabindex="0">
        <div class="card-quote ${needsClamp ? 'clamped' : ''}">${escapeHtml(item.content)}</div>
        ${authorHtml}
        ${sourceHtml}
        <div class="card-meta">
          <span class="card-topic">${item.topic}</span>
          ${tagsHtml}
        </div>
        ${needsClamp ? '<div class="card-expand-hint"></div>' : ''}
      </div>
    `;
  });
  
  wisdomGrid.innerHTML = html;
  
  // Attach click handlers
  wisdomGrid.querySelectorAll('.wisdom-card').forEach(card => {
    card.addEventListener('click', () => {
      const idx = parseInt(card.dataset.index);
      openModal(idx);
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const idx = parseInt(card.dataset.index);
        openModal(idx);
      }
    });
  });
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Initial render
applyFilters();

// ============================================
// MODAL
// ============================================
const modal = document.getElementById('modal');
const modalQuote = document.getElementById('modalQuote');
const modalTags = document.getElementById('modalTags');
const modalClose = document.getElementById('modalClose');
const modalPrev = document.getElementById('modalPrev');
const modalNext = document.getElementById('modalNext');

function openModal(globalIndex) {
  currentModalIndex = globalIndex;
  const item = WISDOM_DATA[globalIndex];
  
  modalQuote.textContent = item.content;
  
  const modalAuthor = document.getElementById('modalAuthor');
  const modalSource = document.getElementById('modalSource');
  modalAuthor.textContent = item.author ? '— ' + item.author : '';
  modalSource.textContent = item.source || '';
  
  let tagsHtml = `<span class="card-topic">${item.topic}</span>`;
  item.tags.forEach(t => {
    tagsHtml += `<span class="card-tag">${t}</span>`;
  });
  modalTags.innerHTML = tagsHtml;
  
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  
  // Update nav buttons
  const filteredIndices = filteredData.map(d => WISDOM_DATA.indexOf(d));
  const posInFiltered = filteredIndices.indexOf(globalIndex);
  modalPrev.style.visibility = posInFiltered > 0 ? 'visible' : 'hidden';
  modalNext.style.visibility = posInFiltered < filteredIndices.length - 1 ? 'visible' : 'hidden';
}

function closeModal() {
  modal.classList.remove('open');
  document.body.style.overflow = '';
  currentModalIndex = -1;
}

function navigateModal(dir) {
  const filteredIndices = filteredData.map(d => WISDOM_DATA.indexOf(d));
  const posInFiltered = filteredIndices.indexOf(currentModalIndex);
  const newPos = posInFiltered + dir;
  if (newPos >= 0 && newPos < filteredIndices.length) {
    openModal(filteredIndices[newPos]);
  }
}

modalClose.addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});
modalPrev.addEventListener('click', () => navigateModal(-1));
modalNext.addEventListener('click', () => navigateModal(1));

document.addEventListener('keydown', (e) => {
  if (modal.classList.contains('open')) {
    if (e.key === 'Escape') closeModal();
    if (e.key === 'ArrowLeft') navigateModal(-1);
    if (e.key === 'ArrowRight') navigateModal(1);
  }
});

// ============================================
// KEYBOARD SHORTCUT — press 'R' for random
// ============================================
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (modal.classList.contains('open')) return;
  if (e.key === 'r' || e.key === 'R') {
    showRandomWisdom();
    document.querySelector('.spotlight-section').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
});
