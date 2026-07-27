// js/utils.js
// Shared helper functions used across pages: toasts, date formatting,
// HTML escaping, dark mode, default avatar, and the shared navbar.

const DEFAULT_AVATAR =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f9ce34"/><stop offset="55%" stop-color="#ee2a7b"/><stop offset="100%" stop-color="#6228d7"/>
      </linearGradient></defs>
      <rect width="100" height="100" fill="url(#g)"/>
      <circle cx="50" cy="38" r="18" fill="rgba(255,255,255,0.85)"/>
      <path d="M20 88 Q50 58 80 88 Z" fill="rgba(255,255,255,0.85)"/>
    </svg>`
  );

/** Escape user-generated text before inserting into innerHTML to prevent XSS */
function escapeHTML(str = '') {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/** Resolve an avatar path (or fall back to the default gradient avatar) */
function avatarSrc(path) {
  return path && path.trim() !== '' ? path : DEFAULT_AVATAR;
}

/** Format a date into a relative "time ago" string */
function timeAgo(dateString) {
  const date = new Date(dateString);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

  const intervals = [
    { label: 'y', secs: 31536000 },
    { label: 'mo', secs: 2592000 },
    { label: 'd', secs: 86400 },
    { label: 'h', secs: 3600 },
    { label: 'm', secs: 60 },
  ];

  for (const i of intervals) {
    const count = Math.floor(seconds / i.secs);
    if (count >= 1) return `${count}${i.label} ago`;
  }
  return 'just now';
}

/** Show a toast notification */
function showToast(message, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type === 'error' ? 'error' : ''}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

/** Wrap an API call: shows toast + rethrows so callers can add local handling if needed */
async function callApi(promise, { errorPrefix = '' } = {}) {
  try {
    return await promise;
  } catch (err) {
    showToast(errorPrefix ? `${errorPrefix}: ${err.message}` : err.message, 'error');
    throw err;
  }
}

/** Redirect to login if not authenticated. Call at the top of protected pages. */
function requireAuth() {
  if (!Auth.isLoggedIn()) {
    window.location.href = '/login.html';
    return false;
  }
  return true;
}

/** If already logged in, redirect away from login/register pages */
function redirectIfAuthed() {
  if (Auth.isLoggedIn()) {
    window.location.href = '/index.html';
  }
}

/* ------------------------------------------------------------
   Dark mode
   ------------------------------------------------------------ */
function initTheme() {
  const saved = localStorage.getItem('sm_theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('sm_theme', next);
}

/* ------------------------------------------------------------
   Shared Navbar
   ------------------------------------------------------------ */
function renderNavbar(activePage = '') {
  const mount = document.getElementById('navbar-mount');
  if (!mount) return;

  const user = Auth.getUser();
  const loggedIn = Auth.isLoggedIn();

  mount.innerHTML = `
    <nav class="navbar">
      <a href="/index.html" class="logo">SocialSphere</a>
      ${loggedIn ? `
        <div class="nav-search">
          <span class="search-icon">🔍</span>
          <input type="text" id="navSearchInput" placeholder="Search users..." autocomplete="off" />
          <div class="search-results hidden" id="navSearchResults"></div>
        </div>
      ` : '<div></div>'}
      <div class="nav-actions">
        <button class="theme-toggle" id="themeToggleBtn" title="Toggle dark mode" aria-label="Toggle dark mode">
          <span class="knob">${(localStorage.getItem('sm_theme') === 'dark') ? '🌙' : '☀️'}</span>
        </button>
        ${loggedIn ? `
          <a href="/index.html" class="icon-btn" title="Home">🏠</a>
          <a href="/profile.html?id=${user.id}" class="icon-btn" title="Profile">
            <img src="${avatarSrc(user.avatar)}" class="avatar avatar-sm" alt="${escapeHTML(user.username)}" />
          </a>
          <button class="icon-btn" id="logoutBtn" title="Logout">↩️</button>
        ` : `
          <a href="/login.html" class="btn btn-outline btn-sm">Log in</a>
          <a href="/register.html" class="btn btn-gradient btn-sm">Sign up</a>
        `}
      </div>
    </nav>
  `;

  document.getElementById('themeToggleBtn')?.addEventListener('click', () => {
    toggleTheme();
    const knob = document.querySelector('#themeToggleBtn .knob');
    knob.textContent = document.documentElement.getAttribute('data-theme') === 'dark' ? '🌙' : '☀️';
  });

  document.getElementById('logoutBtn')?.addEventListener('click', () => {
    Auth.logout();
  });

  // Live user search
  const searchInput = document.getElementById('navSearchInput');
  const searchResults = document.getElementById('navSearchResults');
  if (searchInput) {
    let debounceTimer;
    searchInput.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      const q = searchInput.value.trim();
      if (!q) {
        searchResults.classList.add('hidden');
        return;
      }
      debounceTimer = setTimeout(async () => {
        try {
          const { users } = await API.searchUsers(q);
          if (!users.length) {
            searchResults.innerHTML = `<div class="search-item">No users found</div>`;
          } else {
            searchResults.innerHTML = users
              .map(
                (u) => `
              <a class="search-item" href="/profile.html?id=${u._id}">
                <img src="${avatarSrc(u.avatar)}" class="avatar avatar-sm" alt="${escapeHTML(u.username)}" />
                <div>
                  <div class="u-name">${escapeHTML(u.username)}</div>
                  <div class="u-full">${escapeHTML(u.fullName || '')}</div>
                </div>
              </a>`
              )
              .join('');
          }
          searchResults.classList.remove('hidden');
        } catch (err) {
          searchResults.classList.add('hidden');
        }
      }, 300);
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.nav-search')) searchResults.classList.add('hidden');
    });
  }
}

// Apply theme immediately on every page load (before navbar renders)
initTheme();
