const TEAM_CURSOR_KEY = "nexus_store_team_cursor_v1";
const THEME_KEY = "nexus_store_theme_v1";
const DEV_CODE = "NEXUS-666";
const DEV_OVERRIDES_KEY = "nexus_dev_price_overrides_v1";
const DEV_AUTH_SESSION_KEY = "nexus_dev_auth_session_v1";
const MAX_PRICE_EGP = 600;

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDxFfNpOCO2D3DN-4AUnb2lq11RITjdzFI",
  databaseUrl: "https://nexus-store-ffc19-default-rtdb.firebaseio.com",
  catalogPath: "nexus/catalog"
};

const FALLBACK_TEAM = [
  { name: "شاحن 1", phone: "201274537732" },
  { name: "شاحن 2", phone: "201012157677" },
  { name: "شاحن 3", phone: "201212135367" },
  { name: "شاحن 4", phone: "201213984129" }
];

const state = {
  version: "2.2.0",
  team: FALLBACK_TEAM.slice(),
  games: [],
  category: "الكل",
  query: "",
  selection: null,
  devMode: false,
  publishing: false
};

const $ = (id) => document.getElementById(id);

function showToast(msg) {
  const t = $("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.remove("show"), 2200);
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function applyTheme(themeName) {
  const valid = ["crimson", "violet", "cyan", "gold", "emerald"];
  const theme = valid.includes(themeName) ? themeName : "crimson";
  document.documentElement.setAttribute("data-theme", theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (_) {}
  document.querySelectorAll(".theme-dot").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.theme === theme);
  });
}

function getNextTeamMember(advance = false) {
  const list = Array.isArray(state.team) && state.team.length ? state.team : FALLBACK_TEAM;
  let idx = 0;
  try {
    const raw = Number(localStorage.getItem(TEAM_CURSOR_KEY) || "0");
    if (Number.isFinite(raw) && raw >= 0) idx = raw % list.length;
  } catch (_) {}
  const member = list[idx] || FALLBACK_TEAM[0];
  if (advance) {
    try {
      localStorage.setItem(TEAM_CURSOR_KEY, String((idx + 1) % list.length));
    } catch (_) {}
  }
  return member;
}

function suggestAutoGift(price) {
  if (price >= 500) return "هدية VIP (إطار + نقاط ولاء)";
  if (price >= 200) return "هدية متوسطة (نقاط ولاء)";
  return "هدية بسيطة (كود خصم تالي)";
}

function sanitizeGames(rawGames) {
  if (!Array.isArray(rawGames)) return [];
  return rawGames
    .filter((g) => g && typeof g === "object" && g.name)
    .map((g, i) => ({
      id: String(g.id || `game-${i + 1}`),
      name: String(g.name),
      category: String(g.category || "ألعاب متنوعة"),
      currency: String(g.currency || ""),
      method: g.method === "code" ? "code" : "id",
      inputLabel: String(g.inputLabel || "معرّف اللاعب (ID)"),
      gift: String(g.gift || ""),
      packages: Array.isArray(g.packages)
        ? g.packages.map((p) => ({
            label: String(p?.label || ""),
            usd: Number(p?.usd || 0),
            price: Math.min(Math.max(Math.round(Number(p?.price || 0)), 1), MAX_PRICE_EGP)
          }))
        : []
    }));
}

function applySavedOverrides() {
  try {
    const map = JSON.parse(localStorage.getItem(DEV_OVERRIDES_KEY) || "{}");
    if (!map || typeof map !== "object") return;
    state.games.forEach((g) => {
      (g.packages || []).forEach((p, idx) => {
        const val = Number(map[`${g.id}:${idx}`]);
        if (Number.isFinite(val) && val > 0) {
          p.price = Math.min(Math.round(val), MAX_PRICE_EGP);
        }
      });
    });
  } catch (_) {}
}

function getFirebaseCatalogUrl(authToken = "") {
  const rawBase = String(FIREBASE_CONFIG.databaseUrl || "").trim();
  if (!/^https:\/\/[a-z0-9.-]+\.(firebaseio\.com|firebasedatabase\.app)$/i.test(rawBase.replace(/\/+$/, ""))) {
    return null;
  }
  const base = rawBase.replace(/\/+$/, "");
  const path = String(FIREBASE_CONFIG.catalogPath || "nexus/catalog")
    .replace(/[^a-zA-Z0-9_/-]/g, "")
    .replace(/^\/+|\/+$/g, "");
  const query = authToken ? `?auth=${encodeURIComponent(authToken)}` : "";
  return `${base}/${path}.json${query}`;
}

function readAuthSession() {
  try {
    const raw = sessionStorage.getItem(DEV_AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.idToken || !parsed?.expiresAt) return null;
    if (Date.now() >= Number(parsed.expiresAt) - 15000) return null;
    return parsed;
  } catch (_) {
    return null;
  }
}

function saveAuthSession(data) {
  const expiresInSec = Number(data.expiresIn || 3600);
  const session = {
    idToken: String(data.idToken),
    refreshToken: String(data.refreshToken || ""),
    email: String(data.email || ""),
    expiresAt: Date.now() + expiresInSec * 1000
  };
  try {
    sessionStorage.setItem(DEV_AUTH_SESSION_KEY, JSON.stringify(session));
  } catch (_) {}
  return session;
}

async function refreshAuthSession(refreshToken) {
  const apiKey = String(FIREBASE_CONFIG.apiKey || "").trim();
  if (!apiKey || !refreshToken) return null;
  const res = await fetch(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken
    })
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (!data?.id_token) return null;
  return saveAuthSession({
    idToken: data.id_token,
    refreshToken: data.refresh_token || refreshToken,
    expiresIn: data.expires_in || 3600
  });
}

async function signInDeveloper() {
  const apiKey = String(FIREBASE_CONFIG.apiKey || "").trim();
  if (!apiKey || apiKey.includes("YOUR_FIREBASE_WEB_API_KEY")) {
    showToast("أضف Firebase Web API Key في script.js");
    return null;
  }

  const email = (prompt("بريد المطور (Firebase Auth):") || "").trim();
  if (!email) {
    showToast("تم الإلغاء");
    return null;
  }
  const password = prompt("كلمة مرور المطور:") || "";
  if (!password) {
    showToast("تم الإلغاء");
    return null;
  }

  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true })
  });

  if (!res.ok) {
    showToast("بيانات الدخول غير صحيحة");
    return null;
  }

  const data = await res.json();
  if (!data?.idToken) return null;
  return saveAuthSession(data);
}

async function getDeveloperIdToken(forcePrompt = false) {
  let session = readAuthSession();
  if (!session && !forcePrompt) {
    try {
      const old = JSON.parse(sessionStorage.getItem(DEV_AUTH_SESSION_KEY) || "null");
      if (old?.refreshToken) {
        session = await refreshAuthSession(old.refreshToken);
      }
    } catch (_) {}
  }
  if (!session) {
    session = await signInDeveloper();
  }
  return session?.idToken || null;
}

async function fetchFirebaseCatalog() {
  const url = getFirebaseCatalogUrl();
  if (!url) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url, { cache: "no-store", signal: controller.signal });
    if (!res.ok) return null;
    const data = await res.json();
    const cleaned = sanitizeGames(data?.games);
    return cleaned.length ? cleaned : null;
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function publishCatalogToFirebase() {
  if (state.publishing) return;
  if (!getFirebaseCatalogUrl()) {
    showToast("رابط Firebase غير صالح");
    return;
  }
  if (!state.games.length) {
    showToast("لا يوجد كتالوج للنشر");
    return;
  }

  state.publishing = true;
  const btn = $("btnPublishCatalog");
  if (btn) btn.disabled = true;

  try {
    let idToken = await getDeveloperIdToken(false);
    if (!idToken) return;

    showToast("جاري النشر للكل...");

    const payload = {
      games: sanitizeGames(state.games),
      updatedAt: new Date().toISOString()
    };

    const sendPut = async (token) => {
      const url = getFirebaseCatalogUrl(token);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      try {
        return await fetch(url, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal
        });
      } finally {
        clearTimeout(timer);
      }
    };

    let res = await sendPut(idToken);
    if (res.status === 401 || res.status === 403) {
      try { sessionStorage.removeItem(DEV_AUTH_SESSION_KEY); } catch (_) {}
      idToken = await getDeveloperIdToken(true);
      if (!idToken) return;
      res = await sendPut(idToken);
    }

    if (res.status === 401 || res.status === 403) {
      showToast("الحساب غير مصرح له بالنشر");
      return;
    }
    if (!res.ok) {
      showToast("فشل النشر — حاول مرة أخرى");
      return;
    }

    try {
      localStorage.removeItem(DEV_OVERRIDES_KEY);
    } catch (_) {}
    showToast("تم النشر للكل");
  } catch (_) {
    showToast("تعذر الاتصال بـ Firebase");
  } finally {
    state.publishing = false;
    if (btn) btn.disabled = false;
  }
}

function activateDevMode() {
  state.devMode = true;
  document.body.classList.add("dev-mode");
  const ov = $("hackerOverlay");
  if (ov) {
    ov.classList.add("show");
    clearTimeout(activateDevMode._timer);
    activateDevMode._timer = setTimeout(() => ov.classList.remove("show"), 2000);
  }
  renderGames();
  showToast("تم تفعيل وضع المطور");
}

function exitDevMode() {
  state.devMode = false;
  document.body.classList.remove("dev-mode");
  renderGames();
  showToast("تم إغلاق وضع المطور");
}

function setSidebar(open) {
  $("sidebar")?.classList.toggle("open", open);
  $("sidebarBackdrop")?.classList.toggle("show", open);
}

function renderCategories() {
  const cats = ["الكل", ...new Set(state.games.map((g) => g.category))];
  const box = $("categoryList");
  if (!box) return;
  box.innerHTML = cats.map((c) => `
    <button class="cat-btn ${c === state.category ? "active" : ""}" type="button" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>
  `).join("");
  box.querySelectorAll(".cat-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.category = btn.dataset.cat;
      renderCategories();
      renderGames();
      setSidebar(false);
    });
  });
}

function renderGames() {
  const q = state.query.trim().toLowerCase();
  const list = state.games.filter((g) => {
    const okCat = state.category === "الكل" || g.category === state.category;
    const okQ = !q || g.name.toLowerCase().includes(q) || g.category.toLowerCase().includes(q);
    return okCat && okQ;
  });

  const grid = $("gamesGrid");
  if (!grid) return;
  if (!list.length) {
    grid.innerHTML = `<div class="game-card">لا توجد ألعاب مطابقة.</div>`;
    return;
  }

  grid.innerHTML = list.map((g, i) => `
    <article class="game-card" style="animation-delay:${Math.min(i * 20, 200)}ms">
      <div class="game-top">
        <h2>${escapeHtml(g.name)}</h2>
        <span class="tag">${escapeHtml(g.category)}</span>
      </div>
      <div class="method-badge">${g.method === "code" ? "شحن بكود" : "شحن عبر ID"}</div>
      <div class="gift-note">${escapeHtml(g.gift || suggestAutoGift(g.packages?.[0]?.price || 100))}</div>
      <div class="pkgs">
        ${(g.packages || []).map((p, idx) => `
          <button class="pkg-btn" type="button" data-gid="${escapeHtml(g.id)}" data-pidx="${idx}">
            <strong>${escapeHtml(p.label)}</strong>
            <span>${Number(p.price)} ج.م</span>
            <span class="edit-price-btn" data-edit-gid="${escapeHtml(g.id)}" data-edit-pidx="${idx}" title="تعديل السعر">✎</span>
          </button>
        `).join("")}
      </div>
    </article>
  `).join("");

  grid.querySelectorAll(".edit-price-btn").forEach((pen) => {
    pen.addEventListener("click", (e) => {
      e.stopPropagation();
      const gid = pen.dataset.editGid;
      const pidx = Number(pen.dataset.editPidx);
      const game = state.games.find((x) => x.id === gid);
      const pkg = game?.packages?.[pidx];
      if (!pkg) return;

      const raw = prompt(`سعر ${game.name} (${pkg.label}) بالجنيه (حد أقصى ${MAX_PRICE_EGP}):`, pkg.price);
      if (raw === null) return;
      const next = Number(raw);
      if (!Number.isFinite(next) || next <= 0) {
        showToast("أدخل رقمًا صحيحًا أكبر من 0");
        return;
      }

      pkg.price = Math.min(Math.round(next), MAX_PRICE_EGP);
      try {
        const map = JSON.parse(localStorage.getItem(DEV_OVERRIDES_KEY) || "{}");
        map[`${gid}:${pidx}`] = pkg.price;
        localStorage.setItem(DEV_OVERRIDES_KEY, JSON.stringify(map));
      } catch (_) {}
      renderGames();
      showToast("تم التعديل — اضغط نشر للكل");
    });
  });

  grid.querySelectorAll(".pkg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const game = state.games.find((x) => x.id === btn.dataset.gid);
      const pkg = game?.packages?.[Number(btn.dataset.pidx)];
      if (game && pkg) openOrderModal(game, pkg);
    });
  });
}

function openOrderModal(game, pkg) {
  const gift = game.gift || suggestAutoGift(pkg.price);
  state.selection = { game, pkg, gift };

  $("sumGame").textContent = game.name;
  $("sumPkg").textContent = pkg.label;
  $("sumPrice").textContent = `${pkg.price} ج.م`;
  $("sumGift").textContent = gift;

  const lbl = document.querySelector('label[for="playerIdInput"]');
  const inp = $("playerIdInput");
  if (game.method === "code") {
    if (lbl) lbl.textContent = "رقم واتساب أو بريد لاستلام الكود — مطلوب";
    if (inp) inp.placeholder = "مثال: 010xxxxxxxx أو name@email.com";
  } else {
    if (lbl) lbl.textContent = `${game.inputLabel || "معرّف اللاعب (ID)"} — مطلوب`;
    if (inp) inp.placeholder = "مثال: 5123456789";
  }

  try {
    $("playerIdInput").value = localStorage.getItem("nexus_last_player_id") || "";
  } catch (_) {
    $("playerIdInput").value = "";
  }
  $("orderError").textContent = "";
  $("orderModal")?.classList.add("open");
  $("playerIdInput")?.focus();
}

function closeOrderModal() {
  $("orderModal")?.classList.remove("open");
}

$("btnCopyPlayerId")?.addEventListener("click", async () => {
  const val = $("playerIdInput")?.value.trim() || "";
  if (!val) {
    showToast("اكتب البيانات الأول");
    $("playerIdInput")?.focus();
    return;
  }
  try {
    await navigator.clipboard.writeText(val);
    showToast("تم النسخ");
  } catch (_) {
    $("playerIdInput")?.select();
    document.execCommand("copy");
    showToast("تم النسخ");
  }
});

$("btnConfirmWhatsapp")?.addEventListener("click", () => {
  const playerId = $("playerIdInput")?.value.trim() || "";
  const customerName = $("customerNameInput")?.value.trim() || "عميل";
  if (!playerId) {
    $("orderError").textContent = "أدخل البيانات المطلوبة أولًا.";
    $("playerIdInput")?.focus();
    return;
  }
  try {
    localStorage.setItem("nexus_last_player_id", playerId);
  } catch (_) {}

  const { game, pkg, gift } = state.selection || {};
  if (!game || !pkg) return;

  const agent = getNextTeamMember(true);
  const deliveryType = game.method === "code" ? "كود شحن" : (game.inputLabel || "ID اللاعب");

  const msg = [
    `طلب شحن - Nexus Store (${state.version})`,
    `العميل: ${customerName}`,
    `اللعبة: ${game.name}`,
    `الباقة: ${pkg.label}`,
    `السعر: ${pkg.price} ج.م`,
    `الهدية: ${gift}`,
    `${deliveryType}: ${playerId}`
  ].join("\n");

  const phone = String(agent.phone || "").replace(/\D/g, "");
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  window.open(url, "_blank", "noopener,noreferrer");
  showToast("جاري فتح واتساب");
  closeOrderModal();
});

$("btnPublishCatalog")?.addEventListener("click", () => {
  publishCatalogToFirebase();
});

$("btnExportCatalog")?.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ games: sanitizeGames(state.games) }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "catalog.json";
  a.click();
  URL.revokeObjectURL(a.href);
  showToast("تم تصدير catalog.json");
});

$("btnResetDevPrices")?.addEventListener("click", () => {
  try {
    localStorage.removeItem(DEV_OVERRIDES_KEY);
  } catch (_) {}
  showToast("تمت الاستعادة — حدّث الصفحة");
});

$("btnExitDev")?.addEventListener("click", exitDevMode);

document.querySelectorAll(".theme-dot").forEach((btn) => {
  btn.addEventListener("click", () => applyTheme(btn.dataset.theme));
});

$("btnToggleSidebar")?.addEventListener("click", () => setSidebar(true));
$("btnCloseSidebar")?.addEventListener("click", () => setSidebar(false));
$("sidebarBackdrop")?.addEventListener("click", () => setSidebar(false));
$("btnCloseModal")?.addEventListener("click", closeOrderModal);

$("searchInput")?.addEventListener("input", (e) => {
  const val = e.target.value;
  if (val.trim().toUpperCase() === DEV_CODE) {
    e.target.value = "";
    state.query = "";
    activateDevMode();
    return;
  }
  state.query = val;
  renderGames();
});

document.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "d") {
    const code = prompt("كود المطور:");
    if (code && code.trim().toUpperCase() === DEV_CODE) activateDevMode();
  }
});

async function init() {
  let savedTheme = "crimson";
  try {
    savedTheme = localStorage.getItem(THEME_KEY) || "crimson";
  } catch (_) {}
  applyTheme(savedTheme);

  try {
    const uRes = await fetch("./update.json", { cache: "no-store" });
    if (uRes.ok) {
      const u = await uRes.json();
      state.version = String(u.version || state.version);
      if (Array.isArray(u.team) && u.team.length) state.team = u.team;
      if ($("appVersionBadge")) $("appVersionBadge").textContent = `v${state.version}`;
    }
  } catch (_) {}

  const remoteGames = await fetchFirebaseCatalog();
  if (remoteGames) {
    state.games = remoteGames;
  } else {
    try {
      const cRes = await fetch("./catalog.json", { cache: "no-store" });
      if (cRes.ok) {
        const c = await cRes.json();
        state.games = sanitizeGames(c.games);
      }
    } catch (_) {}
  }

  applySavedOverrides();
  renderCategories();
  renderGames();
}

init();