const TEAM_CURSOR_KEY = "nexus_store_team_cursor_v1";
const THEME_KEY = "nexus_store_theme_v1";
const DEV_CODE = "NEXUS-666";
const DEV_OVERRIDES_KEY = "nexus_dev_price_overrides_v1";
const DEV_DRAFT_KEY = "nexus_dev_catalog_draft_v1";
const DEV_AUTH_SESSION_KEY = "nexus_dev_auth_session_v1";
const MAX_PRICE_EGP = 999999;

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
  hasDraft: false,
  publishing: false,
  editingGameId: null,
  editingPkgTarget: null,
  pendingDeleteGameId: null,
  flashSale: null
};

const $ = (id) => document.getElementById(id);

function showToast(msg) {
  const t = $("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.remove("show"), 2300);
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function initIntroSplash() {
  const intro = $("nexusIntro");
  if (!intro) return;
  const killIntro = () => {
    intro.classList.add("is-leaving");
    setTimeout(() => {
      intro.style.display = "none";
      intro.remove();
    }, 600);
  };
  setTimeout(killIntro, 1500);
  window.addEventListener("error", killIntro, { once: true });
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


const DEFAULT_BADGES = {
  "PUBG Mobile": "hot",
  "Free Fire": "hot",
  "Call of Duty Mobile": "hot",
  "eFootball": "hot",
  "EA FC Mobile": "offer",
  "Roblox": "hot",
  "Valorant": "offer",
  "Steam Gift Card": "offer"
};

const AVATAR_GRADIENTS = {
  "باتل رويال": "linear-gradient(135deg, #f97316, #b91c1c)",
  "شوتر": "linear-gradient(135deg, #ef4444, #7f1d1d)",
  "كورة": "linear-gradient(135deg, #10b981, #065f46)",
  "رياضة": "linear-gradient(135deg, #14b8a6, #0f766e)",
  "ألعاب حروب": "linear-gradient(135deg, #8b5cf6, #4c1d95)",
  "استراتيجية": "linear-gradient(135deg, #f59e0b, #92400e)",
  "أنمي وRPG": "linear-gradient(135deg, #ec4899, #831843)",
  "تطبيقات ولايف": "linear-gradient(135deg, #06b6d4, #155e75)",
  "بطاقات وأكواد": "linear-gradient(135deg, #6366f1, #312e81)",
  "ألعاب متنوعة": "linear-gradient(135deg, #a855f7, #581c87)"
};

function getGameBadge(g) {
  if (g.badge === "hot" || g.badge === "offer") return g.badge;
  return DEFAULT_BADGES[g.name] || "";
}

function getGameInitials(g) {
  const cur = String(g.currency || "").trim();
  if (/^uc$/i.test(cur)) return "UC";
  if (/^cp$/i.test(cur)) return "CP";
  if (/^vp$/i.test(cur)) return "VP";
  if (/^nc$/i.test(cur)) return "NC";
  if (/diamonds/i.test(cur)) return "💎";
  if (/gems/i.test(cur)) return "💠";
  if (/gold/i.test(cur)) return "🪙";
  if (/coins/i.test(cur)) return "⚽";
  if (/fc points/i.test(cur)) return "FC";
  if (/robux/i.test(cur)) return "R$";
  if (/nitro/i.test(cur)) return "N";
  if (/usd/i.test(cur)) return "$";
  const words = String(g.name || "G").trim().split(/\s+/);
  return words.length > 1 ? (words[0][0] + words[1][0]).toUpperCase() : words[0].slice(0, 2).toUpperCase();
}

function getFlashEndAt() {
  const customEnd = Number(state.flashSale?.endAt || 0);
  if (customEnd > Date.now() + 1000) return customEnd;
  const key = "nexus_flash_sale_end_v1";
  let endAt = 0;
  try { endAt = Number(localStorage.getItem(key) || "0"); } catch (_) {}
  if (!Number.isFinite(endAt) || endAt <= Date.now() + 5000) {
    endAt = Date.now() + 3 * 3600 * 1000;
    try { localStorage.setItem(key, String(endAt)); } catch (_) {}
  }
  return endAt;
}

function initFlashSaleTimer() {
  const update = () => {
    const endAt = getFlashEndAt();
    let diff = Math.max(0, Math.floor((endAt - Date.now()) / 1000));
    const h = String(Math.floor(diff / 3600)).padStart(2, "0");
    const m = String(Math.floor((diff % 3600) / 60)).padStart(2, "0");
    const s = String(diff % 60).padStart(2, "0");
    if ($("fsHours")) $("fsHours").textContent = h;
    if ($("fsMins")) $("fsMins").textContent = m;
    if ($("fsSecs")) $("fsSecs").textContent = s;
  };
  update();
  clearInterval(initFlashSaleTimer._int);
  initFlashSaleTimer._int = setInterval(update, 1000);

  const daySeed = new Date().getDate() * 3 + new Date().getHours();
  if ($("todayOrdersCount")) $("todayOrdersCount").textContent = `+${95 + (daySeed % 85)}`;
}

let deferredInstallPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
});

$("btnInstallPwa")?.addEventListener("click", async () => {
  if (deferredInstallPrompt) {
    try {
      deferredInstallPrompt.prompt();
      const res = await deferredInstallPrompt.userChoice;
      if (res?.outcome === "accepted") showToast("تم تثبيت التطبيق بنجاح ✅");
      deferredInstallPrompt = null;
      return;
    } catch (_) {}
  }
  showToast("اضغط زر المشاركة / القائمة ثم «إضافة إلى الشاشة الرئيسية» 📲");
});

$("btnGrabFlashSale")?.addEventListener("click", () => {
  const fs = state.flashSale;
  const target = (fs?.gameId && state.games.find((g) => g.id === fs.gameId))
    || state.games.find((g) => getGameBadge(g) === "offer" || /pubg/i.test(g.name))
    || state.games[0];
  if (!target) {
    showToast("لا توجد عروض متاحة حاليًا");
    return;
  }
  const pkg = (fs?.pkgLabel && fs?.pkgPrice > 0)
    ? { label: fs.pkgLabel, price: Math.round(fs.pkgPrice), usd: 0 }
    : (target.packages?.[Math.min(2, (target.packages?.length || 1) - 1)] || target.packages?.[0]);
  if (!pkg) {
    showToast("لا توجد باقة محددة للعرض");
    return;
  }
  openOrderModal(target, pkg);
});

function refreshFlashSaleCard() {
  const card = $("flashSaleCard");
  const addEmptyBtn = $("btnAddFlashSaleEmpty");
  const fs = state.flashSale;

  if (fs && fs.enabled === false) {
    card?.classList.add("is-hidden-offer");
    addEmptyBtn?.classList.add("is-visible");
    return;
  }

  card?.classList.remove("is-hidden-offer");
  addEmptyBtn?.classList.remove("is-visible");

  const target = (fs?.gameId && state.games.find((g) => g.id === fs.gameId))
    || state.games.find((g) => getGameBadge(g) === "offer" || /pubg/i.test(g.name))
    || state.games[0];
  if (!target || !target.packages?.length) return;
  const defaultPkg = target.packages[Math.min(2, target.packages.length - 1)];

  if ($("flashSaleBadge")) $("flashSaleBadge").textContent = fs?.badge || "⚡ عرض مؤقت — فلاش سيل";
  if ($("flashSaleTitle")) {
    $("flashSaleTitle").textContent = fs?.title || `${target.name} — ${defaultPkg.label} (${defaultPkg.price} ج.م)`;
  }
  if ($("flashSaleSub")) {
    $("flashSaleSub").textContent = fs?.sub || `${target.method === "code" ? "شحن بكود فوري" : "شحن فوري عبر ID"} • ${target.gift || "هدية مع الطلب"}`;
  }
}

function openFlashEditorModal() {
  const fs = state.flashSale && state.flashSale.enabled !== false ? state.flashSale : {};
  const sel = $("feGameSelect");
  if (sel) {
    sel.innerHTML = state.games.map((g) => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)}</option>`).join("");
    if (fs.gameId && state.games.some((g) => g.id === fs.gameId)) sel.value = fs.gameId;
  }
  $("feBadge").value = fs.badge || "⚡ عرض مؤقت — فلاش سيل";
  $("feTitle").value = fs.title || ($("flashSaleTitle")?.textContent || "");
  $("feSub").value = fs.sub || ($("flashSaleSub")?.textContent || "");

  const remSec = Math.max(0, Math.floor((getFlashEndAt() - Date.now()) / 1000));
  $("feHours").value = Math.floor(remSec / 3600) || 3;
  $("feMinutes").value = Math.floor((remSec % 3600) / 60);
  $("fePkgLabel").value = fs.pkgLabel || "";
  $("fePkgPrice").value = fs.pkgPrice > 0 ? fs.pkgPrice : "";
  $("flashEditorError").textContent = "";
  $("flashEditorModal")?.classList.add("open");
}

function closeFlashEditorModal() {
  $("flashEditorModal")?.classList.remove("open");
}

function saveFlashEditor() {
  const title = $("feTitle").value.trim();
  if (!title) {
    $("flashEditorError").textContent = "اكتب عنوان العرض أولًا.";
    return;
  }
  const hrs = Math.max(0, Math.min(720, Math.floor(Number($("feHours").value || 0))));
  const mins = Math.max(0, Math.min(59, Math.floor(Number($("feMinutes").value || 0))));
  const totalMs = (hrs * 3600 + mins * 60) * 1000;
  const endAt = Date.now() + (totalMs > 0 ? totalMs : 3600 * 1000);
  const pkgPrice = Math.max(0, Math.round(Number($("fePkgPrice").value || 0)));

  state.flashSale = {
    enabled: true,
    badge: $("feBadge").value.trim() || "⚡ عرض مؤقت — فلاش سيل",
    title,
    sub: $("feSub").value.trim(),
    gameId: $("feGameSelect").value || (state.games[0]?.id || ""),
    pkgLabel: $("fePkgLabel").value.trim(),
    pkgPrice,
    endAt
  };
  try { localStorage.setItem("nexus_flash_sale_end_v1", String(endAt)); } catch (_) {}
  saveCatalogDraft();
  refreshFlashSaleCard();
  initFlashSaleTimer();
  closeFlashEditorModal();
  showToast("تم حفظ العرض والوقت — اضغط نشر للكل");
}

$("btnEditFlashSale")?.addEventListener("click", openFlashEditorModal);
$("btnAddFlashSaleEmpty")?.addEventListener("click", openFlashEditorModal);
$("btnDeleteFlashSale")?.addEventListener("click", () => {
  state.flashSale = { enabled: false };
  saveCatalogDraft();
  refreshFlashSaleCard();
  showToast("تم إخفاء العرض — اضغط نشر للكل");
});
$("btnCloseFlashEditor")?.addEventListener("click", closeFlashEditorModal);
$("btnCancelFlashEditor")?.addEventListener("click", closeFlashEditorModal);
$("btnSaveFlashEditor")?.addEventListener("click", saveFlashEditor);
$("flashEditorModal")?.addEventListener("click", (e) => {
  if (e.target === $("flashEditorModal")) closeFlashEditorModal();
});

function suggestAutoGift(price) {
  if (price >= 500) return "هدية VIP (إطار + نقاط ولاء)";
  if (price >= 200) return "هدية متوسطة (نقاط ولاء)";
  return "هدية بسيطة (كود خصم تالي)";
}

function sanitizeImageUrl(url) {
  const s = String(url || "").trim();
  if (!s) return "";
  if (/^(https?:\/\/|data:image\/)/i.test(s)) return s;
  return "";
}

function sanitizeFlashSale(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (raw.enabled === false) return { enabled: false };
  return {
    enabled: true,
    badge: String(raw.badge || "⚡ عرض مؤقت — فلاش سيل"),
    title: String(raw.title || ""),
    sub: String(raw.sub || ""),
    gameId: String(raw.gameId || ""),
    pkgLabel: String(raw.pkgLabel || ""),
    pkgPrice: Number(raw.pkgPrice || 0),
    endAt: Number(raw.endAt || 0)
  };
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
      badge: g.badge === "hot" || g.badge === "offer" ? g.badge : "",
      image: sanitizeImageUrl(g.image),
      packages: Array.isArray(g.packages)
        ? g.packages
            .filter((p) => p && String(p.label || "").trim())
            .map((p) => ({
              label: String(p.label).trim(),
              usd: Number(p.usd || 0),
              price: Math.min(Math.max(Math.round(Number(p.price || 1)), 1), MAX_PRICE_EGP)
            }))
        : []
    }));
}

function setDraftState(dirty) {
  state.hasDraft = Boolean(dirty);
  document.body.classList.toggle("has-dev-draft", state.hasDraft);
}

function saveCatalogDraft() {
  try {
    localStorage.setItem(DEV_DRAFT_KEY, JSON.stringify({ games: sanitizeGames(state.games), flashSale: sanitizeFlashSale(state.flashSale) }));
    setDraftState(true);
  } catch (_) {}
}

function clearCatalogDraft() {
  try {
    localStorage.removeItem(DEV_DRAFT_KEY);
    localStorage.removeItem(DEV_OVERRIDES_KEY);
  } catch (_) {}
  setDraftState(false);
}

function readCatalogDraft() {
  try {
    const raw = localStorage.getItem(DEV_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const cleaned = sanitizeGames(parsed?.games);
    if (parsed?.flashSale !== undefined) state.flashSale = sanitizeFlashSale(parsed.flashSale);
    return cleaned.length ? cleaned : null;
  } catch (_) {
    return null;
  }
}

function applySavedOverrides() {
  try {
    const map = JSON.parse(localStorage.getItem(DEV_OVERRIDES_KEY) || "{}");
    if (!map || typeof map !== "object" || !Object.keys(map).length) return;
    state.games.forEach((g) => {
      (g.packages || []).forEach((p, idx) => {
        const val = Number(map[`${g.id}:${idx}`]);
        if (Number.isFinite(val) && val > 0) {
          p.price = Math.min(Math.round(val), MAX_PRICE_EGP);
        }
      });
    });
    setDraftState(true);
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
  try {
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
  } catch (_) {
    return null;
  }
}

function promptDevCredentialsModal() {
  return new Promise((resolve) => {
    const modal = $("devAuthModal");
    const emailEl = $("devEmailInput");
    const passEl = $("devPassInput");
    const errEl = $("devAuthError");
    if (!modal || !emailEl || !passEl) return resolve(null);

    errEl.textContent = "";
    passEl.value = "";
    modal.classList.add("open");
    emailEl.focus();

    const cleanup = (result) => {
      modal.classList.remove("open");
      $("btnSubmitDevAuth")?.removeEventListener("click", onSubmit);
      $("btnCancelDevAuth")?.removeEventListener("click", onCancel);
      $("btnCloseDevAuth")?.removeEventListener("click", onCancel);
      modal.removeEventListener("click", onBackdrop);
      resolve(result);
    };
    const onCancel = () => cleanup(null);
    const onBackdrop = (e) => { if (e.target === modal) cleanup(null); };
    const onSubmit = () => {
      const email = emailEl.value.trim();
      const password = passEl.value;
      if (!email || !password) {
        errEl.textContent = "أدخل البريد الإلكتروني وكلمة المرور.";
        return;
      }
      cleanup({ email, password });
    };

    $("btnSubmitDevAuth")?.addEventListener("click", onSubmit);
    $("btnCancelDevAuth")?.addEventListener("click", onCancel);
    $("btnCloseDevAuth")?.addEventListener("click", onCancel);
    modal.addEventListener("click", onBackdrop);
  });
}

async function signInDeveloper() {
  const apiKey = String(FIREBASE_CONFIG.apiKey || "").trim();
  if (!apiKey || apiKey.includes("YOUR_FIREBASE_WEB_API_KEY")) {
    showToast("أضف Firebase Web API Key في script.js");
    return null;
  }

  const creds = await promptDevCredentialsModal();
  if (!creds) {
    showToast("تم الإلغاء");
    return null;
  }

  try {
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: creds.email, password: creds.password, returnSecureToken: true })
    });

    if (!res.ok) {
      showToast("بيانات الدخول غير صحيحة");
      return null;
    }

    const data = await res.json();
    if (!data?.idToken) return null;
    return saveAuthSession(data);
  } catch (_) {
    showToast("تعذر الاتصال بـ Firebase Auth");
    return null;
  }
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
    if (data?.flashSale !== undefined) state.flashSale = sanitizeFlashSale(data.flashSale);
    return cleaned.length ? cleaned : null;
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function loadLiveCatalog() {
  const remoteGames = await fetchFirebaseCatalog();
  if (remoteGames) return remoteGames;

  try {
    const cRes = await fetch("./catalog.json", { cache: "no-store" });
    if (cRes.ok) {
      const c = await cRes.json();
      const cleaned = sanitizeGames(c.games);
      if (cleaned.length) return cleaned;
    }
  } catch (_) {}

  if (Array.isArray(window.__NEXUS_EMBEDDED_CATALOG__)) {
    return sanitizeGames(window.__NEXUS_EMBEDDED_CATALOG__);
  }
  return [];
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
      flashSale: sanitizeFlashSale(state.flashSale),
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

    clearCatalogDraft();
    showToast("تم النشر للكل ✅");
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
    activateDevMode._timer = setTimeout(() => ov.classList.remove("show"), 1800);
  }
  renderGames();
  showToast("تم تفعيل وضع المطور");
}

function exitDevMode() {
  state.devMode = false;
  document.body.classList.remove("dev-mode");
  closePkgEditorModal();
  closeGameEditorModal();
  closeDeleteConfirmModal();
  closeFlashEditorModal();
  renderGames();
  showToast("تم إغلاق وضع المطور");
}

function setSidebar(open) {
  const isOpen = Boolean(open);
  $("sidebar")?.classList.toggle("open", isOpen);
  $("sidebarBackdrop")?.classList.toggle("show", isOpen);
  document.documentElement.classList.toggle("sidebar-open", isOpen);
  document.body.classList.toggle("sidebar-open", isOpen);
}

const CATEGORY_ICONS = {
  "الكل": "🎮",
  "باتل رويال": "🪂",
  "شوتر": "🎯",
  "كورة": "⚽",
  "رياضة": "🏆",
  "ألعاب حروب": "⚔️",
  "استراتيجية": "🧠",
  "أنمي وRPG": "🌸",
  "تطبيقات ولايف": "📡",
  "بطاقات وأكواد": "💳",
  "ألعاب متنوعة": "🎲"
};

function getCatIcon(cat) {
  return CATEGORY_ICONS[cat] || "🏷️";
}

function renderCategories() {
  const cats = ["الكل", ...new Set(state.games.map((g) => g.category))];
  if (state.category !== "الكل" && !cats.includes(state.category)) {
    state.category = "الكل";
  }
  const box = $("categoryList");
  if (box) {
    box.innerHTML = cats.map((c) => {
      const count = c === "الكل" ? state.games.length : state.games.filter((g) => g.category === c).length;
      return `
      <button class="cat-btn ${c === state.category ? "active" : ""}" type="button" data-cat="${escapeHtml(c)}">
        <span class="cat-btn-left"><span class="cat-ico">${getCatIcon(c)}</span><span>${escapeHtml(c)}</span></span>
        <span class="cat-count">${count}</span>
      </button>`;
    }).join("");
    box.querySelectorAll(".cat-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.cat;
        renderCategories();
        renderGames();
        setSidebar(false);
      });
    });
  }

  const chipsBar = $("quickChipsBar");
  if (chipsBar) {
    chipsBar.innerHTML = cats.map((c) => `
      <button class="quick-chip ${c === state.category ? "active" : ""}" type="button" data-cat="${escapeHtml(c)}" role="tab" aria-selected="${c === state.category}">${getCatIcon(c)} ${escapeHtml(c)}</button>
    `).join("");
    chipsBar.querySelectorAll(".quick-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.cat;
        renderCategories();
        renderGames();
      });
    });
  }

  const dl = $("categorySuggestions");
  if (dl) {
    dl.innerHTML = [...new Set(state.games.map((g) => g.category))]
      .map((c) => `<option value="${escapeHtml(c)}"></option>`)
      .join("");
  }
}

function renderGames() {
  const q = state.query.trim().toLowerCase();
  const list = state.games.filter((g) => {
    const okCat = state.category === "الكل" || g.category === state.category;
    const okQ = !q || g.name.toLowerCase().includes(q) || g.category.toLowerCase().includes(q);
    return okCat && okQ;
  });

  const countBadge = $("gamesCountBadge");
  if (countBadge) {
    countBadge.textContent = state.category === "الكل" && !q
      ? `${list.length} لعبة وبطاقة`
      : `${list.length} من ${state.games.length}`;
  }

  const grid = $("gamesGrid");
  if (!grid) return;
  if (!list.length) {
    grid.innerHTML = `<div class="game-card">لا توجد ألعاب مطابقة.</div>`;
    return;
  }

  grid.innerHTML = list.map((g, i) => {
    const badge = getGameBadge(g);
    const badgeHtml = badge === "hot"
      ? `<span class="game-ribbon hot">🔥 الأكثر طلبًا</span>`
      : badge === "offer"
        ? `<span class="game-ribbon offer">⚡ عرض خاص</span>`
        : "";
    const avatarBg = AVATAR_GRADIENTS[g.category] || AVATAR_GRADIENTS["ألعاب متنوعة"];
    return `
    <article class="game-card ${badge ? `is-${badge}` : ""}" style="animation-delay:${Math.min(i * 14, 160)}ms">
      <div class="game-dev-controls">
        <button class="card-dev-btn edit-game-btn" type="button" data-edit-game="${escapeHtml(g.id)}" title="تعديل اللعبة والباقات" aria-label="تعديل اللعبة">✎</button>
        <button class="card-dev-btn delete-game-btn" type="button" data-del-game="${escapeHtml(g.id)}" title="حذف اللعبة" aria-label="حذف اللعبة">−</button>
      </div>
      <div class="game-top">
        <div class="game-head-left">
          ${g.image
            ? `<img class="game-avatar-img" src="${escapeHtml(g.image)}" alt="${escapeHtml(g.name)}" loading="lazy" /><span class="game-avatar" style="background:${avatarBg};display:none">${escapeHtml(getGameInitials(g))}</span>`
            : `<span class="game-avatar" style="background:${avatarBg}">${escapeHtml(getGameInitials(g))}</span>`}
          <h2>${escapeHtml(g.name)}</h2>
        </div>
        <span class="tag">${escapeHtml(g.category)}</span>
      </div>
      <div class="game-meta-row">
        <div class="method-badge">${g.method === "code" ? "شحن بكود" : "شحن عبر ID"}</div>
        ${badgeHtml}
      </div>
      <div class="gift-note">${escapeHtml(g.gift || suggestAutoGift(g.packages?.[0]?.price || 100))}</div>
      <div class="pkgs">
        ${(g.packages || []).map((p, idx) => `
          <button class="pkg-btn" type="button" data-gid="${escapeHtml(g.id)}" data-pidx="${idx}">
            <strong>${escapeHtml(p.label)}</strong>
            <span class="pkg-price">${Number(p.price)} ج.م</span>
            <span class="edit-price-btn" data-edit-gid="${escapeHtml(g.id)}" data-edit-pidx="${idx}" title="تعديل اسم وسعر الباقة">✎</span>
          </button>
        `).join("")}
      </div>
      <button class="add-pkg-inline-btn" type="button" data-add-pkg-gid="${escapeHtml(g.id)}">＋ إضافة باقة جديدة</button>
    </article>`;
  }).join("");

  // استبدال أي صورة لا تتحمّل بالأيقونة الملونة تلقائيًا
  grid.querySelectorAll(".game-avatar-img").forEach((img) => {
    img.addEventListener("error", () => {
      img.style.display = "none";
      const next = img.nextElementSibling;
      if (next) next.style.display = "grid";
    }, { once: true });
  });

  // تعديل اللعبة كاملة (قلم أعلى الكارت)
  grid.querySelectorAll(".edit-game-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openGameEditorModal(btn.dataset.editGame);
    });
  });

  // حذف اللعبة (سالب أعلى الكارت)
  grid.querySelectorAll(".delete-game-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openDeleteConfirmModal(btn.dataset.delGame);
    });
  });

  // إضافة باقة مباشرة للعبة من الكارت
  grid.querySelectorAll(".add-pkg-inline-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openGameEditorModal(btn.dataset.addPkgGid, true);
    });
  });

  // تعديل باقة واحدة (قلم على الباقة)
  grid.querySelectorAll(".edit-price-btn").forEach((pen) => {
    pen.addEventListener("click", (e) => {
      e.stopPropagation();
      openPkgEditorModal(pen.dataset.editGid, Number(pen.dataset.editPidx));
    });
  });

  // فتح نافذة الطلب للمستخدم
  grid.querySelectorAll(".pkg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const game = state.games.find((x) => x.id === btn.dataset.gid);
      const pkg = game?.packages?.[Number(btn.dataset.pidx)];
      if (game && pkg) openOrderModal(game, pkg);
    });
  });
}

/* ==================== نافذة الطلب ==================== */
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

/* ==================== نافذة تعديل باقة سريعة ==================== */
function openPkgEditorModal(gid, pidx) {
  const game = state.games.find((x) => x.id === gid);
  const pkg = game?.packages?.[pidx];
  if (!game || !pkg) return;

  state.editingPkgTarget = { gid, pidx };
  $("pkgEditorTitle").textContent = `✎ تعديل باقة — ${game.name}`;
  $("pkgLabelInput").value = pkg.label || "";
  $("pkgPriceInput").value = Number(pkg.price || 1);
  $("pkgEditorError").textContent = "";
  $("pkgEditorModal")?.classList.add("open");
  $("pkgLabelInput")?.focus();
}

function closePkgEditorModal() {
  $("pkgEditorModal")?.classList.remove("open");
  state.editingPkgTarget = null;
}

function savePkgEditor() {
  const target = state.editingPkgTarget;
  if (!target) return;
  const game = state.games.find((x) => x.id === target.gid);
  const pkg = game?.packages?.[target.pidx];
  if (!game || !pkg) return;

  const label = $("pkgLabelInput").value.trim();
  const price = Math.round(Number($("pkgPriceInput").value));
  if (!label) {
    $("pkgEditorError").textContent = "اكتب اسم الباقة أولًا.";
    return;
  }
  if (!Number.isFinite(price) || price <= 0) {
    $("pkgEditorError").textContent = "أدخل سعرًا صحيحًا أكبر من 0.";
    return;
  }

  pkg.label = label;
  pkg.price = Math.min(price, MAX_PRICE_EGP);
  saveCatalogDraft();
  renderGames();
  closePkgEditorModal();
  showToast("تم تعديل الباقة — اضغط نشر للكل");
}

function deletePkgFromModal() {
  const target = state.editingPkgTarget;
  if (!target) return;
  const game = state.games.find((x) => x.id === target.gid);
  if (!game || !Array.isArray(game.packages)) return;

  if (game.packages.length <= 1) {
    $("pkgEditorError").textContent = "لا يمكن حذف آخر باقة — احذف اللعبة لو عايز.";
    return;
  }
  game.packages.splice(target.pidx, 1);
  saveCatalogDraft();
  renderGames();
  closePkgEditorModal();
  showToast("تم حذف الباقة — اضغط نشر للكل");
}

/* ==================== نافذة إضافة / تعديل لعبة كاملة ==================== */
function appendPkgEditorRow(label = "", price = "") {
  const list = $("editorPackagesList");
  if (!list) return;
  const row = document.createElement("div");
  row.className = "pkg-editor-row";
  row.innerHTML = `
    <input class="input pkg-row-label" type="text" placeholder="اسم الباقة (مثال: 60 UC)" value="${escapeHtml(label)}" />
    <input class="input pkg-row-price" type="number" min="1" step="1" placeholder="السعر" value="${price === "" ? "" : Number(price)}" />
    <button class="pkg-row-del" type="button" title="حذف السطر" aria-label="حذف السطر">✕</button>
  `;
  row.querySelector(".pkg-row-del").addEventListener("click", () => {
    if (list.querySelectorAll(".pkg-editor-row").length <= 1) {
      showToast("لازم يكون فيه باقة واحدة على الأقل");
      return;
    }
    row.remove();
  });
  list.appendChild(row);
  return row;
}

function openGameEditorModal(gameId = null, addEmptyPkg = false) {
  state.editingGameId = gameId;
  const isEdit = Boolean(gameId);
  const game = isEdit ? state.games.find((x) => x.id === gameId) : null;

  $("gameEditorTitle").textContent = isEdit ? `✎ تعديل: ${game?.name || ""}` : "➕ إضافة لعبة جديدة";
  $("geName").value = game?.name || "";
  $("geCategory").value = game?.category || "";
  $("geCurrency").value = game?.currency || "";
  $("geMethod").value = game?.method === "code" ? "code" : "id";
  $("geInputLabel").value = game?.inputLabel || "";
  if ($("geImageUrl")) {
    $("geImageUrl").value = game?.image || "";
    const prev = $("geImagePreview");
    if (prev) {
      if (game?.image) { prev.src = game.image; prev.classList.remove("hidden"); }
      else { prev.removeAttribute("src"); prev.classList.add("hidden"); }
    }
  }
  $("geGift").value = game?.gift || "+ هدية نقاط/أولوية شحن";
  if ($("geBadge")) $("geBadge").value = game?.badge || "";
  $("gameEditorError").textContent = "";

  const list = $("editorPackagesList");
  list.innerHTML = "";
  if (game && Array.isArray(game.packages) && game.packages.length) {
    game.packages.forEach((p) => appendPkgEditorRow(p.label, p.price));
  } else {
    appendPkgEditorRow("", "");
  }
  if (addEmptyPkg) {
    const newRow = appendPkgEditorRow("", "");
    setTimeout(() => newRow?.querySelector(".pkg-row-label")?.focus(), 40);
  }

  $("gameEditorModal")?.classList.add("open");
  if (!addEmptyPkg) $("geName")?.focus();
}

function closeGameEditorModal() {
  $("gameEditorModal")?.classList.remove("open");
  state.editingGameId = null;
}

function saveGameEditor() {
  const name = $("geName").value.trim();
  const category = $("geCategory").value.trim() || "ألعاب متنوعة";
  const currency = $("geCurrency").value.trim();
  const method = $("geMethod").value === "code" ? "code" : "id";
  const inputLabel = $("geInputLabel").value.trim() || (method === "code" ? "يُرسل كود شحن (Redeem Code)" : "معرّف اللاعب (Player ID)");
  const gift = $("geGift").value.trim() || "+ هدية نقاط/أولوية شحن";
  const badge = $("geBadge")?.value === "hot" || $("geBadge")?.value === "offer" ? $("geBadge").value : "";
  const image = sanitizeImageUrl($("geImageUrl")?.value || "");

  if (!name) {
    $("gameEditorError").textContent = "اكتب اسم اللعبة أو البطاقة.";
    return;
  }

  const rows = [...document.querySelectorAll("#editorPackagesList .pkg-editor-row")];
  const packages = [];
  for (const row of rows) {
    const label = row.querySelector(".pkg-row-label").value.trim();
    const priceVal = row.querySelector(".pkg-row-price").value.trim();
    if (!label && !priceVal) continue;
    const price = Math.round(Number(priceVal));
    if (!label || !Number.isFinite(price) || price <= 0) {
      $("gameEditorError").textContent = "كل باقة لازم يكون لها اسم وسعر أكبر من 0.";
      return;
    }
    packages.push({ label, usd: 0, price: Math.min(price, MAX_PRICE_EGP) });
  }

  if (!packages.length) {
    $("gameEditorError").textContent = "أضف باقة واحدة على الأقل باسم وسعر.";
    return;
  }

  if (state.editingGameId) {
    const existing = state.games.find((g) => g.id === state.editingGameId);
    if (existing) {
      existing.name = name;
      existing.category = category;
      existing.currency = currency;
      existing.method = method;
      existing.inputLabel = inputLabel;
      existing.gift = gift;
      existing.badge = badge;
      existing.image = image;
      existing.packages = packages;
    }
    showToast("تم حفظ تعديلات اللعبة — اضغط نشر للكل");
  } else {
    const newId = `game-${Date.now()}`;
    state.games.push({ id: newId, name, category, currency, method, inputLabel, gift, badge, image, packages });
    showToast("تمت إضافة اللعبة — اضغط نشر للكل");
  }

  saveCatalogDraft();
  renderCategories();
  renderGames();
  refreshFlashSaleCard();
  closeGameEditorModal();
}

/* ==================== نافذة تأكيد حذف لعبة ==================== */
function openDeleteConfirmModal(gameId) {
  const game = state.games.find((g) => g.id === gameId);
  if (!game) return;
  state.pendingDeleteGameId = gameId;
  $("deleteGameName").textContent = game.name;
  $("deleteConfirmModal")?.classList.add("open");
}

function closeDeleteConfirmModal() {
  $("deleteConfirmModal")?.classList.remove("open");
  state.pendingDeleteGameId = null;
}

function confirmDeleteGame() {
  const gid = state.pendingDeleteGameId;
  if (!gid) return;
  state.games = state.games.filter((g) => g.id !== gid);
  saveCatalogDraft();
  renderCategories();
  renderGames();
  closeDeleteConfirmModal();
  showToast("تم حذف اللعبة — اضغط نشر للكل");
}

/* ==================== ربط الأحداث ==================== */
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

$("btnAddGameFab")?.addEventListener("click", () => openGameEditorModal(null));
$("btnPublishCatalog")?.addEventListener("click", () => publishCatalogToFirebase());
$("btnResetDevPrices")?.addEventListener("click", async () => {
  clearCatalogDraft();
  state.flashSale = null;
  state.games = await loadLiveCatalog();
  refreshFlashSaleCard();
  initFlashSaleTimer();
  renderCategories();
  renderGames();
  showToast("تمت استعادة الكتالوج الأصلي");
});
$("btnExitDev")?.addEventListener("click", exitDevMode);

$("btnClosePkgEditor")?.addEventListener("click", closePkgEditorModal);
$("btnSavePkgEditor")?.addEventListener("click", savePkgEditor);
$("btnDeletePkgFromModal")?.addEventListener("click", deletePkgFromModal);

$("btnCloseGameEditor")?.addEventListener("click", closeGameEditorModal);
$("btnCancelGameEditor")?.addEventListener("click", closeGameEditorModal);
$("btnSaveGameEditor")?.addEventListener("click", saveGameEditor);
$("btnAddPkgRow")?.addEventListener("click", () => {
  const newRow = appendPkgEditorRow("", "");
  newRow?.querySelector(".pkg-row-label")?.focus();
});

$("btnCloseDeleteConfirm")?.addEventListener("click", closeDeleteConfirmModal);
$("btnCancelDeleteGame")?.addEventListener("click", closeDeleteConfirmModal);
$("btnConfirmDeleteGame")?.addEventListener("click", confirmDeleteGame);

document.querySelectorAll(".theme-dot").forEach((btn) => {
  btn.addEventListener("click", () => applyTheme(btn.dataset.theme));
});

$("btnToggleSidebar")?.addEventListener("click", () => setSidebar(true));
$("btnCloseSidebar")?.addEventListener("click", () => setSidebar(false));
$("sidebarBackdrop")?.addEventListener("click", () => setSidebar(false));
$("btnCloseModal")?.addEventListener("click", closeOrderModal);

// إغلاق أي نافذة عند الضغط على الخلفية
["orderModal", "pkgEditorModal", "gameEditorModal", "deleteConfirmModal"].forEach((id) => {
  $(id)?.addEventListener("click", (e) => {
    if (e.target === $(id)) {
      if (id === "orderModal") closeOrderModal();
      else if (id === "pkgEditorModal") closePkgEditorModal();
      else if (id === "gameEditorModal") closeGameEditorModal();
      else if (id === "deleteConfirmModal") closeDeleteConfirmModal();
    }
  });
});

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
    e.preventDefault();
    const modal = $("devCodeModal");
    if (modal) {
      $("devCodeInput").value = "";
      $("devCodeError").textContent = "";
      modal.classList.add("open");
      $("devCodeInput")?.focus();
    }
  }
  if (e.key === "Escape") {
    closeOrderModal();
    closePkgEditorModal();
    closeGameEditorModal();
    closeDeleteConfirmModal();
    closeFlashEditorModal();
    $("devCodeModal")?.classList.remove("open");
    $("devAuthModal")?.classList.remove("open");
    setSidebar(false);
  }
});


function closeDevCodeModal() {
  $("devCodeModal")?.classList.remove("open");
}
$("btnCloseDevCode")?.addEventListener("click", closeDevCodeModal);
$("btnCancelDevCode")?.addEventListener("click", closeDevCodeModal);
$("btnSubmitDevCode")?.addEventListener("click", () => {
  const code = ($("devCodeInput")?.value || "").trim().toUpperCase();
  if (code === DEV_CODE) {
    closeDevCodeModal();
    activateDevMode();
  } else {
    $("devCodeError").textContent = "كود غير صحيح.";
  }
});
$("devCodeModal")?.addEventListener("click", (e) => {
  if (e.target === $("devCodeModal")) closeDevCodeModal();
});


$("geImageUrl")?.addEventListener("input", (e) => {
  const safe = sanitizeImageUrl(e.target.value);
  const prev = $("geImagePreview");
  if (!prev) return;
  if (safe) {
    prev.src = safe;
    prev.classList.remove("hidden");
  } else {
    prev.removeAttribute("src");
    prev.classList.add("hidden");
  }
});

async function init() {
  initIntroSplash();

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

  const draft = readCatalogDraft();
  if (draft) {
    state.games = draft;
    setDraftState(true);
  } else {
    state.games = await loadLiveCatalog();
    applySavedOverrides();
  }

  renderCategories();
  renderGames();
  refreshFlashSaleCard();
  initFlashSaleTimer();
}

init();
