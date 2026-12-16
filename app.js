// ==========================================
// 🐺 WOLF WORKSPACE TRACKER — LOGIC & STATE
// ==========================================
const IS_LOCAL_HOST =
  window.location.hostname === "127.0.0.1" ||
  window.location.hostname === "localhost";

const TRACKER_CONFIG = {
  USE_LIVE_API: true,
  API_BASE_URL: IS_LOCAL_HOST
    ? "http://127.0.0.1:8000"
    : "https://wolf-workspace-production.up.railway.app",
  POLL_INTERVAL_MS: 7000,
};

// Sample state for local UI testing
let users = [
  {
    id: "usr_01",
    name: "WolfPrime",
    email: "wolfprime@workspace.app",
    status: "online",
    isNewToday: false,
    progress: 92,
    projects: 6,
    notebooks: 14,
    library: 23,
    chats: 41,
    lastSeen: "Active now"
  },
  {
    id: "usr_02",
    name: "Amina K.",
    email: "amina.k@student.ke",
    status: "online",
    isNewToday: true,
    progress: 64,
    projects: 2,
    notebooks: 5,
    library: 9,
    chats: 12,
    lastSeen: "Active 1m ago"
  },
  {
    id: "usr_03",
    name: "Brian M.",
    email: "brian.dev@mail.com",
    status: "offline",
    isNewToday: false,
    progress: 45,
    projects: 1,
    notebooks: 3,
    library: 4,
    chats: 7,
    lastSeen: "2h ago"
  },
  {
    id: "usr_04",
    name: "SpamBot_99",
    email: "bot99@temp.xyz",
    status: "online",
    isNewToday: true,
    progress: 12,
    projects: 0,
    notebooks: 0,
    library: 1,
    chats: 89,
    lastSeen: "Active now • High request rate"
  }
];

let feedEvents = [
  { text: "✨ New user Amina K. joined Wolf Workspace", time: "14 mins ago" },
  { text: "🟢 WolfPrime started a workspace session", time: "28 mins ago" },
  { text: "⚠️ High chat rate detected on SpamBot_99", time: "2 mins ago" }
];

let currentFilter = "all";
let pendingAction = null;

//WOLF AI CHATS TRACKER HELPER//
function normalizeTrackerUsers(rawUsers) {
  if (!Array.isArray(rawUsers)) return [];
  return rawUsers.map((u) => ({
    ...u,
    chats: u.chats ?? u.ai_chats ?? u.chat_count ?? 0,
  }));
}


// ==========================================
// UI HELPERS
// ==========================================

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.style.display = "block";
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.style.display = "none";
  }, 3000);
}

function addFeedEvent(text) {
  feedEvents.unshift({ text, time: "Just now" });
  if (feedEvents.length > 15) feedEvents.pop();
  renderFeed();
}

function updateStats() {
  const onlineCount = users.filter((u) => u.status === "online").length;
  const totalCount = users.length;
  const newCount = users.filter((u) => u.isNewToday).length;
  const avgProgress = totalCount
    ? Math.round(users.reduce((sum, u) => sum + u.progress, 0) / totalCount)
    : 0;

  document.getElementById("statOnline").textContent = onlineCount;
  document.getElementById("statTotal").textContent = totalCount;
  document.getElementById("statNew").textContent = newCount;
  document.getElementById("statProgress").textContent = `${avgProgress}%`;
  syncQuotaSidebarBadge();

}

// ==========================================
// RENDERING
// ==========================================

function renderUsers() {
  const query = document.getElementById("searchInput").value.trim().toLowerCase();
  const list = document.getElementById("userList");

  const filtered = users.filter((u) => {
    const matchesFilter = currentFilter === "all" || u.status === currentFilter;
    const matchesQuery =
      u.name.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query);
    return matchesFilter && matchesQuery;
  });

  document.getElementById("showingCount").textContent = `${filtered.length} user(s)`;

  if (!filtered.length) {
    list.innerHTML = `<div class="feed-item feed-empty">No users match this filter.</div>`;
    return;
  }

  list.innerHTML = filtered
    .map((u) => {
      const initials = u.name.slice(0, 2).toUpperCase();
      const badgeClass =
        u.status === "online"
          ? "badge-online"
          : u.status === "suspended"
          ? "badge-suspended"
          : "badge-offline";
      const dotClass =
        u.status === "online"
          ? "dot-online"
          : u.status === "suspended"
          ? "dot-suspended"
          : "dot-offline";

      return `
        <div class="user-card">
          <div class="user-top">
            <div class="user-identity">
              <div class="avatar">
                ${initials}
                <span class="online-dot ${dotClass}"></span>
              </div>
              <div>
                <div class="user-name">
                  ${u.name}
                  ${
                    u.isNewToday
                      ? '<span class="badge badge-online badge-new">NEW</span>'
                      : ""
                  }
                </div>
                <div class="user-email">${u.email}</div>
              </div>
            </div>
            <span class="badge ${badgeClass}">${u.status}</span>
          </div>

          <div class="progress-wrap">
            <div class="progress-header">
              <span>Workspace Progress</span>
              <span><strong>${u.progress}%</strong></span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" style="width: ${u.progress}%;"></div>
            </div>
          </div>
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 11px; margin-bottom: 10px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08); font-size: 0.78rem;">
            <span style="color: var(--text-muted); font-weight: 600; white-space: nowrap;">Tasks</span>
            <span style="color: var(--text-main, #f8fafc); white-space: nowrap;">
              <strong>${u.tasks || 0}</strong> total &bull; <strong>${u.completedTasks || 0}</strong> completed
            </span>
          </div>
          
          <div class = "mini-stats">
          <div class="mini-box"><div class="mini-num">${u.projects ?? 0}</div><div class="mini-lbl">Projects</div></div> 
    <div class = "mini-box" ><div class="mini-num">${u.notebooks ?? 0}</div> 
    <div class = "mini-lbl" > Notebooks </div></div>
    <div class="mini-box"><div class="mini-num">${u.library ?? 0}</div>
    <div class="mini-lbl">Library</div></div> 
    <div class = "mini-box" ><div class="mini-num">${u.chats ?? 0}</div> 
    <div class = "mini-lbl" > AI Chats </div></div>
            </div>
     <div class="user-actions">
            <span class="last-seen">${u.lastSeen}</span>
            <div class="action-btns">
              ${
                u.status === "online"
                  ? `<button class="btn btn-warn" data-user-id="${u.id}" data-action="logout">Force Logout</button>`
                  : ""
              }
              ${
                u.status === "suspended"
                  ? `<button class="btn btn-success" data-user-id="${u.id}" data-action="reinstate">Reinstate</button>`
                  : `<button class="btn btn-danger" data-user-id="${u.id}" data-action="suspend">Suspend</button>`
              }
            
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderFeed() {
  const feed = document.getElementById("activityFeed");
  feed.innerHTML = feedEvents
    .map(
      (item) => `
      <div class="feed-item">
        <div>${item.text}</div>
        <div class="feed-time">${item.time}</div>
      </div>
    `
    )
    .join("");
}

// ==========================================
// MODERATION MODAL & ACTIONS
// ==========================================

function openActionModal(userId, action) {
  const user = users.find((u) => u.id === userId);
  if (!user) return;

  pendingAction = { userId, action };
  const titleEl = document.getElementById("modalTitle");
  const descEl = document.getElementById("modalDesc");
  const reasonEl = document.getElementById("modalReason");
  const confirmBtn = document.getElementById("modalConfirmBtn");

  reasonEl.value = "";
  reasonEl.style.display = action === "reinstate" ? "none" : "block";

  if (action === "logout") {
    titleEl.textContent = `Force Logout ${user.name}?`;
    descEl.textContent =
      "This will immediately terminate their active Wolf Workspace session and send them back to the login screen.";
    confirmBtn.className = "btn btn-warn";
    confirmBtn.textContent = "Force Logout";
  } else if (action === "suspend") {
    titleEl.textContent = `Suspend ${user.name}?`;
    descEl.textContent =
      "This will log them out immediately and block them from signing back into Wolf Workspace until reinstated.";
    confirmBtn.className = "btn btn-danger";
    confirmBtn.textContent = "Suspend User";
  } else {
    titleEl.textContent = `Reinstate ${user.name}?`;
    descEl.textContent = "This will restore their access to Wolf Workspace.";
    confirmBtn.className = "btn btn-success";
    confirmBtn.textContent = "Reinstate";
  }

  document.getElementById("actionModal").style.display = "flex";
}

function closeModal() {
  document.getElementById("actionModal").style.display = "none";
  pendingAction = null;
}

async function executeModalAction() {
  if (!pendingAction) return;
  const { userId, action } = pendingAction;
  const reason = document.getElementById("modalReason").value.trim();
  const user = users.find((u) => u.id === userId);
  if (!user) return;

  if (TRACKER_CONFIG.USE_LIVE_API) {
    const adminKey = typeof getTrackerAdminKey === "function" ? getTrackerAdminKey() : "";
    if (!adminKey) {
      closeModal();
      if (typeof showAdminAuthModal === "function") {
        showAdminAuthModal("Unlock admin access to moderate users.");
      }
      return;
    }

    try {
      const res = await fetch(`${TRACKER_CONFIG.API_BASE_URL}/api/tracker/moderate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": adminKey,
        },
        body: JSON.stringify({
          user_id: user.id,
          action,
          reason,
        }),
      });

      if (res.status === 401) {
        if (typeof setTrackerAdminKey === "function") setTrackerAdminKey("");
        closeModal();
        if (typeof showAdminAuthModal === "function") {
          showAdminAuthModal("Session expired or invalid admin key.");
        }
        return;
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.detail || `Moderation failed (HTTP ${res.status})`);
        return;
      }

      closeModal();
      await refreshTracker(false);
      showToast(`Action "${action}" applied to ${user.name}.`);
      return;
    } catch (err) {
      console.error("Failed to send moderation action:", err);
      showToast("Could not reach Tracker API.");
      return;
    }
  }

  // Fallback local preview mode
  if (action === "logout") {
    user.status = "offline";
    user.lastSeen = "Logged out by admin just now";
    addFeedEvent(`🚪 Forced logout on ${user.name}${reason ? ` (${reason})` : ""}`);
    showToast(`${user.name} has been logged out.`);
  } else if (action === "suspend") {
    user.status = "suspended";
    user.lastSeen = "Suspended by admin";
    addFeedEvent(`⛔ Suspended ${user.name}${reason ? ` (${reason})` : ""}`);
    showToast(`${user.name} has been suspended.`);
  } else if (action === "reinstate") {
    user.status = "offline";
    user.lastSeen = "Reinstated just now";
    addFeedEvent(`✅ Reinstated ${user.name}`);
    showToast(`${user.name} access restored.`);
  }

  closeModal();
  updateStats();
  renderUsers();
}

async function fetchLiveOverview() {
  const badgeText = document.getElementById("connectionText");
  try {
    const res = await fetch(`${TRACKER_CONFIG.API_BASE_URL}/api/tracker/overview`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

      users = normalizeTrackerUsers(data.users);
feedEvents = Array.isArray(data.events) ? data.events : [];
    if (badgeText) badgeText.textContent = "Live API";
  
  } catch (err) {
    console.warn("Tracker API fallback to local state:", err);
    if (badgeText) badgeText.textContent = "Preview / Offline";
  }
}

async function refreshTracker(notify = false) {
  if (TRACKER_CONFIG.USE_LIVE_API) {
    await fetchLiveOverview();
  }
  updateStats();
  renderUsers();
  renderFeed();
  if (notify) showToast("Tracker refreshed");
  window.trackerUsers = users;
}


function startTrackerAutoRefresh(intervalMs = TRACKER_CONFIG.POLL_INTERVAL_MS) {
  if (!TRACKER_CONFIG.USE_LIVE_API) return;
  if (window._trackerPollTimer) clearInterval(window._trackerPollTimer);
  window._trackerPollTimer = setInterval(() => {
    refreshTracker(false);
    window.trackerUsers = users;
  }, intervalMs);
}

function simulateNewUser() {
  const num = users.length + 1;
  const newUser = {
    id: `usr_0${num}`,
    name: `NewWolf_${num}`,
    email: `wolf${num}@workspace.app`,
    status: "online",
    isNewToday: true,
    progress: 15,
    projects: 1,
    notebooks: 0,
    library: 0,
    chats: 1,
    lastSeen: "Joined just now"
  };

  users.unshift(newUser);
  addFeedEvent(`✨ New user ${newUser.name} signed up & logged in`);
  updateStats();
  renderUsers();
  showToast(`New user added: ${newUser.name}`);
}

//WOLF TRACKER//
function trackerUiLog(step, detail = "") {
  console.log(`[WOLF-TRACE][TRACKER][${step}]`, detail);
}

function applyOverviewData(data) {
  trackerUiLog("STREAM_DATA", {
    usersCount: Array.isArray(data.users) ? data.users.length : 0,
    eventsCount: Array.isArray(data.events) ? data.events.length : 0,
    hasAnnouncement: Boolean(data && data.announcement && data.announcement.active),
    sampleUser: Array.isArray(data.users) && data.users[0] ? data.users[0] : null
  });

  users = normalizeTrackerUsers(data.users);
  window.trackerUsers = users;
  feedEvents = Array.isArray(data.events) ? data.events : [];

  if (typeof syncTrackerAnnouncementUI === "function") {
    syncTrackerAnnouncementUI(data.announcement);
  }

  updateStats();
  renderUsers();
  renderFeed();
  trackerUiLog("UI_RENDERED", { renderedUsers: users.length });
}

function connectTrackerStream() {
  const badgeText = document.getElementById("connectionText");
  if (!TRACKER_CONFIG.USE_LIVE_API) {
    trackerUiLog("STREAM_SKIP", "USE_LIVE_API is false");
    return;
  }

  if (window._trackerEventSource) {
    trackerUiLog("STREAM_CLOSE_PREV", "Closing previous EventSource");
    window._trackerEventSource.close();
  }

  const streamUrl = `${TRACKER_CONFIG.API_BASE_URL}/api/tracker/stream`;
  trackerUiLog("STREAM_CONNECT", streamUrl);

  const es = new EventSource(streamUrl);
  window._trackerEventSource = es;

  es.onopen = () => {
    trackerUiLog("STREAM_OPEN", "Connected");
    if (badgeText) badgeText.textContent = "Live Stream";
  };

  es.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      applyOverviewData(data);
      if (badgeText) badgeText.textContent = "Live Stream";
    } catch (err) {
      trackerUiLog("STREAM_PARSE_ERROR", err);
    }
  };

  es.onerror = async (err) => {
    trackerUiLog("STREAM_ERROR", err);
    if (badgeText) badgeText.textContent = "Reconnecting...";
    await fetchLiveOverview();
    updateStats();
    renderUsers();
    renderFeed();
  };
}
//EMAIL DISPATCH CONTROLLER//
let currentEmailMode = "all";
function bindEmailComposerEvents() {
  const openBtn = document.getElementById("openEmailComposerBtn");
  if (openBtn && !openBtn.dataset.boundEmailOpen) {
    openBtn.dataset.boundEmailOpen = "1";
    openBtn.addEventListener("click", (e) => {
      e.preventDefault();
      openEmailModal();
    });
  }

  const closeBtn = document.getElementById("closeEmailModalBtn");
  if (closeBtn && !closeBtn.dataset.boundEmailClose) {
    closeBtn.dataset.boundEmailClose = "1";
    closeBtn.addEventListener("click", closeEmailModal);
  }

  const cancelBtn = document.getElementById("cancelEmailBtn");
  if (cancelBtn && !cancelBtn.dataset.boundEmailCancel) {
    cancelBtn.dataset.boundEmailCancel = "1";
    cancelBtn.addEventListener("click", closeEmailModal);
  }

  const sendBtn = document.getElementById("sendEmailBtn");
  if (sendBtn && !sendBtn.dataset.boundEmailSend) {
    sendBtn.dataset.boundEmailSend = "1";
    sendBtn.addEventListener("click", handleSendTrackerEmail);
  }

  document.querySelectorAll("[data-email-mode]").forEach((btn) => {
    if (!btn.dataset.boundEmailMode) {
      btn.dataset.boundEmailMode = "1";
      btn.addEventListener("click", () => setEmailComposerMode(btn.dataset.emailMode));
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bindEmailComposerEvents);
} else {
  bindEmailComposerEvents();
}


function getValidEmailUsers() {
  const list = Array.isArray(window.trackerUsers) ? window.trackerUsers : [];
  return list.filter((u) => u && u.email && u.email.includes("@"));
}

function populateEmailRecipients(preselectEmail = "") {
  const users = getValidEmailUsers();
  const countEl = document.getElementById("emailAllCount");
  const selectEl = document.getElementById("emailRecipientSelect");

  if (countEl) countEl.textContent = String(users.length);
  if (!selectEl) return;

  selectEl.innerHTML = "";
  users.forEach((u) => {
    const opt = document.createElement("option");
    opt.value = u.email;
    opt.textContent = `${u.name || u.email} (${u.email})`;
    if (preselectEmail && u.email.toLowerCase() === preselectEmail.toLowerCase()) {
      opt.selected = true;
    }
    selectEl.appendChild(opt);
  });
}

function setEmailComposerMode(mode) {
  currentEmailMode = mode === "single" ? "single" : "all";
  document.querySelectorAll("[data-email-mode]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.emailMode === currentEmailMode);
  });

  const singleGroup = document.getElementById("singleRecipientGroup");
  if (singleGroup) {
    singleGroup.classList.toggle("hidden", currentEmailMode !== "single");
  }
}

function openEmailModal(preselectEmail = "") {
  const modal = document.getElementById("emailModal");
  const statusEl = document.getElementById("emailDeliveryStatus");
  if (!modal) return;

  populateEmailRecipients(preselectEmail);
  setEmailComposerMode(preselectEmail ? "single" : "all");
  if (statusEl) statusEl.textContent = "";

  // Close mobile sidebar drawer if open
  const sidebar = document.getElementById("tracker-sidebar");
  const backdrop = document.getElementById("tracker-sidebar-backdrop");
  if (sidebar) sidebar.classList.remove("open");
  if (backdrop) backdrop.classList.add("hidden");

  modal.classList.add("open");
}

function closeEmailModal() {
  const modal = document.getElementById("emailModal");
  if (modal) modal.classList.remove("open");
}
async function handleSendTrackerEmail() {
  const subjectInput = document.getElementById("emailSubjectInput");
  const bodyInput = document.getElementById("emailBodyInput");
  const selectEl = document.getElementById("emailRecipientSelect");
  const statusEl = document.getElementById("emailDeliveryStatus");
  const sendBtn = document.getElementById("sendEmailBtn");

  const subject = (subjectInput?.value || "").trim();
  const body = (bodyInput?.value || "").trim();
  const allUsers = getValidEmailUsers();
  const adminKey = typeof getTrackerAdminKey === "function" ? getTrackerAdminKey() : "";

  if (!adminKey) {
    if (statusEl) statusEl.textContent = "Admin key required. Unlock admin access first.";
    if (typeof showAdminAuthModal === "function") {
      showAdminAuthModal("Enter your admin secret to send emails.");
    }
    return;
  }

  const recipients =
    currentEmailMode === "single"
      ? allUsers.filter((u) => u.email === selectEl?.value)
      : allUsers;

  if (!recipients.length) {
    if (statusEl) statusEl.textContent = "No valid email recipients found.";
    return;
  }
  if (!subject || !body) {
    if (statusEl) statusEl.textContent = "Please enter both a subject and message.";
    return;
  }

  if (sendBtn) {
    sendBtn.disabled = true;
    sendBtn.textContent = "Sending...";
  }
  if (statusEl) {
    statusEl.textContent = `Sending to ${recipients.length} recipient(s)...`;
  }

  try {
    const apiBase =
      (typeof getTrackerApiBase === "function" && getTrackerApiBase()) ||
      (typeof TRACKER_CONFIG !== "undefined" && TRACKER_CONFIG.API_BASE_URL) ||
      (window.WOLF_TRACKER_CONFIG && window.WOLF_TRACKER_CONFIG.API_BASE_URL) ||
      "";

    const res = await fetch(`${apiBase}/api/tracker/email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Key": adminKey,
      },
      body: JSON.stringify({
        mode: currentEmailMode,
        recipients: recipients.map((u) => ({
          email: u.email,
          name: u.name || u.email.split("@")[0],
        })),
        subject,
        body,
      }),
    });

    if (res.status === 401) {
      if (typeof setTrackerAdminKey === "function") setTrackerAdminKey("");
      if (typeof showAdminAuthModal === "function") {
        showAdminAuthModal("Invalid or expired admin key. Please unlock again.");
      }
      throw new Error("Unauthorized (401)");
    }

    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.detail || data.message || `HTTP ${res.status}`);
    }

    if (statusEl) {
      statusEl.textContent = `Sent ${data.sent} email(s)${data.failed ? `, ${data.failed} failed` : ""}.`;
    }
    if (subjectInput) subjectInput.value = "";
    if (bodyInput) bodyInput.value = "";
    setTimeout(closeEmailModal, 900);
  } catch (err) {
    if (statusEl) statusEl.textContent = `Error: ${err.message}`;
  } finally {
    if (sendBtn) {
      sendBtn.disabled = false;
      sendBtn.textContent = "Send Email";
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("openEmailComposerBtn")?.addEventListener("click", () => {
    if (typeof getTrackerAdminKey === "function" && !getTrackerAdminKey()) {
      if (typeof showAdminAuthModal === "function") {
        showAdminAuthModal("Unlock admin access to email users.");
      }
      return;
    }
    openEmailModal();
  });

  document.getElementById("closeEmailModalBtn")?.addEventListener("click", closeEmailModal);
  document.getElementById("cancelEmailBtn")?.addEventListener("click", closeEmailModal);
  document.getElementById("sendEmailBtn")?.addEventListener("click", handleSendTrackerEmail);

  document.querySelectorAll("[data-email-mode]").forEach((btn) => {
    btn.addEventListener("click", () => setEmailComposerMode(btn.dataset.emailMode));
  });

  document.getElementById("adminUnlockBtn")?.addEventListener("click", () => {
    const inputEl = document.getElementById("adminKeyInput");
    if (typeof verifyAndSaveAdminKey === "function") {
      verifyAndSaveAdminKey(inputEl?.value || "");
    }
  });

  document.getElementById("adminKeyInput")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      document.getElementById("adminUnlockBtn")?.click();
    }
  });

  document.getElementById("lockAdminBtn")?.addEventListener("click", () => {
    if (typeof setTrackerAdminKey === "function") setTrackerAdminKey("");
    closeEmailModal();
    if (typeof showAdminAuthModal === "function") {
      showAdminAuthModal("Admin session locked.");
    }
  });
});

//SIDEBAR CONTROLLERS//
function initTrackerSidebar() {
  const sidebar = document.getElementById("tracker-sidebar");
  const toggleBtn = document.getElementById("tracker-sidebar-toggle");
  const closeBtn = document.getElementById("tracker-sidebar-close");
  const backdrop = document.getElementById("tracker-sidebar-backdrop");
  if (!sidebar) return;

  const setOpen = (isOpen) => {
    sidebar.classList.toggle("open", isOpen);
    if (backdrop) backdrop.classList.toggle("hidden", !isOpen);
    if (toggleBtn) toggleBtn.setAttribute("aria-expanded", String(isOpen));
  };

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      setOpen(!sidebar.classList.contains("open"));
    });
  }
  if (closeBtn) {
    closeBtn.addEventListener("click", () => setOpen(false));
  }
  if (backdrop) {
    backdrop.addEventListener("click", () => setOpen(false));
  }

  sidebar.querySelectorAll("[data-tracker-section]").forEach((btn) => {
    btn.addEventListener("click", () => {
      sidebar.querySelectorAll("[data-tracker-section]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      setOpen(false);
    });
  });
}

function addTrackerSidebarItem({ label, onClick, id = "" }) {
  const slotsContainer = document.getElementById("tracker-sidebar-slots");
  if (!slotsContainer) return null;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "tracker-nav-item";
  if (id) btn.id = id;
  btn.textContent = label;
  if (typeof onClick === "function") {
    btn.addEventListener("click", onClick);
  }

  slotsContainer.appendChild(btn);
  return btn;
}

document.addEventListener("DOMContentLoaded", initTrackerSidebar);

//LOCK ADMIN 🗝️ CONTROLLER//
const ADMIN_KEY_STORAGE = "wolf_tracker_admin_key";

function getTrackerAdminKey() {
  try {
    return sessionStorage.getItem(ADMIN_KEY_STORAGE) || "";
  } catch {
    return "";
  }
}

function setTrackerAdminKey(key) {
  try {
    if (key) {
      sessionStorage.setItem(ADMIN_KEY_STORAGE, key.trim());
    } else {
      sessionStorage.removeItem(ADMIN_KEY_STORAGE);
    }
  } catch {
    // Ignore storage errors
  }
}

function getTrackerApiBase() {
  return (
    (typeof TRACKER_CONFIG !== "undefined" && TRACKER_CONFIG.API_BASE_URL) ||
    (window.WOLF_TRACKER_CONFIG && window.WOLF_TRACKER_CONFIG.API_BASE_URL) ||
    ""
  );
}

function showAdminAuthModal(message = "") {
  const modal = document.getElementById("adminAuthModal");
  const errEl = document.getElementById("adminAuthError");
  const inputEl = document.getElementById("adminKeyInput");
  if (errEl) errEl.textContent = message;
  if (modal) modal.classList.add("open");
  if (inputEl) {
    inputEl.value = "";
    setTimeout(() => inputEl.focus(), 50);
  }
}

function hideAdminAuthModal() {
  const modal = document.getElementById("adminAuthModal");
  if (modal) modal.classList.remove("open");
}

async function verifyAndSaveAdminKey(rawKey) {
  const cleanKey = (rawKey || "").trim();
  const errEl = document.getElementById("adminAuthError");
  const unlockBtn = document.getElementById("adminUnlockBtn");

  if (!cleanKey) {
    if (errEl) errEl.textContent = "Please enter the admin secret.";
    return;
  }

  if (unlockBtn) {
    unlockBtn.disabled = true;
    unlockBtn.textContent = "Verifying...";
  }
  if (errEl) errEl.textContent = "";

  try {
    const res = await fetch(`${getTrackerApiBase()}/api/tracker/auth/verify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Key": cleanKey,
      },
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.detail || "Invalid admin key.");
    }

    setTrackerAdminKey(cleanKey);
    hideAdminAuthModal();
  } catch (err) {
    if (errEl) errEl.textContent = err.message || "Authentication failed.";
  } finally {
    if (unlockBtn) {
      unlockBtn.disabled = false;
      unlockBtn.textContent = "Unlock";
    }
  }
}

// LIVE UPDATE CONTROLLER //

const TRACKER_ANNOUNCEMENT_LEVEL_META = {
  info: {
    badge: "LIVE UPDATE FROM ADMIN",
    tag: "ANNOUNCEMENT",
  },
  warning: {
    badge: "LIVE UPDATE FROM ADMIN",
    tag: "SYSTEM NOTICE",
  },
  critical: {
    badge: "LIVE UPDATE FROM ADMIN",
    tag: "URGENT ALERT",
  },
};

let currentTrackerAnnouncement = {
  id: "",
  message: "",
  level: "info",
  active: false,
};

function syncTrackerAnnouncementUI(announcement) {
  currentTrackerAnnouncement =
    announcement && typeof announcement === "object"
      ? announcement
      : { id: "", message: "", level: "info", active: false };

  const badge = document.getElementById("announcementStatusBadge");
  const clearBtn = document.getElementById("clearAnnouncementBtn");
  const isActive = Boolean(
    currentTrackerAnnouncement.active && currentTrackerAnnouncement.message
  );

  if (badge) {
    badge.textContent = isActive
      ? (currentTrackerAnnouncement.level || "info").toUpperCase()
      : "Off";
    badge.className = isActive ? "badge badge-online" : "badge";
  }

  if (clearBtn) {
    clearBtn.style.display = isActive ? "inline-flex" : "none";
  }
}

function openAnnouncementModal() {
  const modal = document.getElementById("announcementModal");
  const input = document.getElementById("announcementMessageInput");
  const levelSelect = document.getElementById("announcementLevelSelect");
  if (!modal) return;

  const isActive = Boolean(
    currentTrackerAnnouncement.active && currentTrackerAnnouncement.message
  );

  if (input) {
    input.value = isActive ? currentTrackerAnnouncement.message : "";
  }
  if (levelSelect) {
    setAnnouncementSeverity(
      isActive && currentTrackerAnnouncement.level
        ? currentTrackerAnnouncement.level
        : "info"
    );
  }

  // Close mobile sidebar if open so the modal isn't covered
  const sidebar = document.getElementById("tracker-sidebar");
  if (sidebar) sidebar.classList.remove("open");

  modal.style.display = "flex";
  input?.focus();
  updateAnnouncementPreview();
}

function closeAnnouncementModal() {
  const modal = document.getElementById("announcementModal");
  if (modal) modal.style.display = "none";
}

function initTrackerAnnouncementControls() {
  const openBtn = document.getElementById("openAnnouncementModalBtn");
  const modal = document.getElementById("announcementModal");
  if (!openBtn || !modal || modal.dataset.bound === "true") return;
  modal.dataset.bound = "true";

  const cancelBtn = document.getElementById("cancelAnnouncementBtn");
  const closeXBtn = document.getElementById("closeAnnouncementModalBtn");
  const publishBtn = document.getElementById("publishAnnouncementBtn");
  const clearBtn = document.getElementById("clearAnnouncementBtn");

  openBtn.addEventListener("click", openAnnouncementModal);
  cancelBtn?.addEventListener("click", closeAnnouncementModal);
  closeXBtn?.addEventListener("click", closeAnnouncementModal);

  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeAnnouncementModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.style.display === "flex") {
      closeAnnouncementModal();
    }
  });

  const inputEl = document.getElementById("announcementMessageInput");
  const levelEl = document.getElementById("announcementLevelSelect");

  inputEl?.addEventListener("input", updateAnnouncementPreview);
  levelEl?.addEventListener("change", updateAnnouncementPreview);

  document.querySelectorAll("#announcementModal .severity-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      setAnnouncementSeverity(btn.dataset.level);
    });
  });

  publishBtn?.addEventListener("click", async () => {
    const ok = await handleSetTrackerAnnouncement(true);
    if (ok) closeAnnouncementModal();
  });

  clearBtn?.addEventListener("click", async () => {
    const ok = await handleSetTrackerAnnouncement(false);
    if (ok) closeAnnouncementModal();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initTrackerAnnouncementControls();
});

async function handleSetTrackerAnnouncement(active) {
  const adminKey =
    typeof getTrackerAdminKey === "function" ? getTrackerAdminKey() : "";
  if (!adminKey) {
    if (typeof showAdminAuthModal === "function") {
      showAdminAuthModal("Unlock admin access to manage workspace announcements.");
    }
    return false;
  }

  const messageInput = document.getElementById("announcementMessageInput");
  const levelSelect = document.getElementById("announcementLevelSelect");
  const message = active ? (messageInput?.value || "").trim() : "";
  const level = levelSelect?.value || "info";

  if (active && !message) {
    showToast("Enter an announcement message first.");
    messageInput?.focus();
    return false;
  }

  const apiBase =
    (typeof getTrackerApiBase === "function" && getTrackerApiBase()) ||
    TRACKER_CONFIG.API_BASE_URL ||
    "";

  try {
    const res = await fetch(`${apiBase}/api/tracker/announcement`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Key": adminKey,
      },
      body: JSON.stringify({ message, level, active }),
    });

    if (res.status === 401) {
      if (typeof setTrackerAdminKey === "function") setTrackerAdminKey("");
      if (typeof showAdminAuthModal === "function") {
        showAdminAuthModal("Session expired or invalid admin key.");
      }
      return false;
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(
        data.detail || `Failed to update announcement (HTTP ${res.status})`
      );
      return false;
    }

    syncTrackerAnnouncementUI(data.announcement);
    if (!active && messageInput) messageInput.value = "";
    showToast(active ? "Live banner published." : "Live banner cleared.");
    return true;
  } catch (err) {
    console.error("Announcement update failed:", err);
    showToast("Could not reach Tracker API.");
    return false;
  }
}

function setAnnouncementSeverity(level) {
  const valid = ["info", "warning", "critical"].includes(level) ? level : "info";
  const hiddenInput = document.getElementById("announcementLevelSelect");
  if (hiddenInput) hiddenInput.value = valid;

  document.querySelectorAll("#announcementModal .severity-pill").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.level === valid);
  });

  updateAnnouncementPreview();
}

function updateAnnouncementPreview() {
  const input = document.getElementById("announcementMessageInput");
  const levelSelect = document.getElementById("announcementLevelSelect");
  const previewBox = document.getElementById("announcementPreviewBox");
  const previewText = document.getElementById("announcementPreviewText");
  const previewTag = document.getElementById("announcementPreviewTag");
  const charCount = document.getElementById("announcementCharCount");
  if (!previewBox || !previewText) return;

  const fullText = input?.value || "";
  const trimmed = fullText.trim();
  const level = ["info", "warning", "critical"].includes(levelSelect?.value)
    ? levelSelect.value
    : "info";
  const meta = TRACKER_ANNOUNCEMENT_LEVEL_META[level];

  if (charCount) {
    charCount.textContent = `${fullText.length} / 240`;
  }

  previewBox.className = `wolf-announcement-banner wolf-announcement-${level}`;
  if (previewTag) {
    previewTag.textContent = meta.tag;
  }
  previewText.textContent =
    trimmed || "Your announcement banner will appear here...";
  previewText.style.opacity = trimmed ? "1" : "0.75";
}

// ==========================================
// ⚡ AI QUOTAS & TOKEN METERING CONTROLLER
// ==========================================
const DEFAULT_QUOTA_LIMIT = 50000;

function extractQuotaUserFields(u) {
  const userId = String(u.user_id || u.id || u.email || "").trim();
  const todayTokens = Number(
    u.daily_usage?.tokens ?? u.tokens_today ?? u.today_tokens ?? 0
  );
  const totalTokens = Number(
    u.total_tokens ?? u.tokens_total ?? u.tokens ?? 0
  );
  const quotaLimit = Number(
    u.daily_token_quota ?? u.quota_limit ?? DEFAULT_QUOTA_LIMIT
  );
  const costUsd = Number(
    u.estimated_cost_usd ?? u.cost_usd ?? 0
  );

  return {
    userId,
    name: u.name || u.email || userId,
    email: u.email || "",
    todayTokens: Number.isFinite(todayTokens) ? todayTokens : 0,
    totalTokens: Number.isFinite(totalTokens) ? totalTokens : 0,
    quotaLimit: Number.isFinite(quotaLimit) && quotaLimit > 0 ? quotaLimit : DEFAULT_QUOTA_LIMIT,
    costUsd: Number.isFinite(costUsd) ? costUsd : 0,
  };
}

function syncQuotaSidebarBadge() {
  const badge = document.getElementById("quotaTodayBadge");
  if (!badge) return;
  const list = Array.isArray(users) ? users : [];
  const totalToday = list.reduce(
    (sum, u) => sum + extractQuotaUserFields(u).todayTokens,
    0
  );
  badge.textContent =
    totalToday >= 1000
      ? `${(totalToday / 1000).toFixed(1)}k tok`
      : `${totalToday} tok`;
}

function escapeQuotaHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderQuotaModalContent() {
  const listEl = document.getElementById("quotaUserList");
  const searchEl = document.getElementById("quotaSearchInput");
  if (!listEl) return;

  const parsed = (Array.isArray(users) ? users : []).map(extractQuotaUserFields);

  const sumToday = parsed.reduce((s, u) => s + u.todayTokens, 0);
  const sumTotal = parsed.reduce((s, u) => s + u.totalTokens, 0);
  const sumCost = parsed.reduce((s, u) => s + u.costUsd, 0);

  const todayEl = document.getElementById("quotaStatToday");
  const totalEl = document.getElementById("quotaStatTotal");
  const costEl = document.getElementById("quotaStatCost");
  if (todayEl) todayEl.textContent = sumToday.toLocaleString();
  if (totalEl) totalEl.textContent = sumTotal.toLocaleString();
  if (costEl) costEl.textContent = `$${sumCost.toFixed(4)}`;
  syncQuotaSidebarBadge();

  const q = (searchEl?.value || "").trim().toLowerCase();
  const filtered = parsed.filter((u) => {
    if (!q) return true;
    return (
      u.userId.toLowerCase().includes(q) ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    );
  });

  if (!filtered.length) {
    listEl.innerHTML = `<div class="feed-item feed-empty">No matching users.</div>`;
    return;
  }

  listEl.innerHTML = filtered
    .map((u) => {
      const pct = Math.min(100, Math.round((u.todayTokens / u.quotaLimit) * 100));
      const barColor =
        pct >= 100 ? "#ef4444" : pct >= 80 ? "#f59e0b" : "#22c55e";

      return `
        <div class="user-card" style="margin-bottom: 10px; padding: 12px;">
          <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px;">
            <div style="min-width: 180px; flex: 1;">
              <div class="user-name">${escapeQuotaHtml(u.name)}</div>
              <div class="user-email">${escapeQuotaHtml(u.email || u.userId)}</div>
              <div style="font-size: 0.8rem; margin-top: 6px;">
                Today: <strong>${u.todayTokens.toLocaleString()}</strong> / ${u.quotaLimit.toLocaleString()} (${pct}%)
                &bull; Total: <strong>${u.totalTokens.toLocaleString()}</strong>
                &bull; Cost: <strong>$${u.costUsd.toFixed(4)}</strong>
              </div>
              <div class="progress-bar" style="margin-top: 6px;">
                <div class="progress-fill" style="width: ${pct}%; background: ${barColor};"></div>
              </div>
            </div>

            <div style="display: flex; align-items: center; gap: 8px; width: 100%; justify-content: flex-end;">
  <input
    type="number"
    min="100"
    step="100"
    value="${u.quotaLimit}"
    class="search-input"
    style="flex: 1; min-width: 90px; max-width: 160px; padding: 8px 10px; box-sizing: border-box;"
    data-quota-input="${escapeQuotaHtml(u.userId)}"
    aria-label="Daily token quota for ${escapeQuotaHtml(u.name)}"
  />
  <button
    type="button"
    class="btn btn-primary"
    style="flex-shrink: 0; white-space: nowrap;"
    data-save-quota="${escapeQuotaHtml(u.userId)}"
  >
    Save
  </button>
</div>
          </div>
        </div>
      `;
    })
    .join("");
}

async function handleSaveUserQuota(userId, saveBtn) {
  const adminKey = typeof getTrackerAdminKey === "function" ? getTrackerAdminKey() : "";
  const statusEl = document.getElementById("quotaModalStatus");
  const listEl = document.getElementById("quotaUserList");

  if (!adminKey) {
    closeQuotaModal();
    if (typeof showAdminAuthModal === "function") {
      showAdminAuthModal("Unlock admin access to update daily quotas.");
    }
    return;
  }

  const inputEl = listEl?.querySelector(`[data-quota-input="${CSS.escape(userId)}"]`);
  const nextQuota = Math.max(100, Number(inputEl?.value || DEFAULT_QUOTA_LIMIT));

  if (saveBtn) saveBtn.disabled = true;
  if (statusEl) statusEl.textContent = `Saving daily quota for ${userId}...`;

  try {
    const apiBase =
      (typeof getTrackerApiBase === "function" && getTrackerApiBase()) ||
      TRACKER_CONFIG.API_BASE_URL ||
      "";

    const res = await fetch(`${apiBase}/api/tracker/admin/quota`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Key": adminKey,
      },
      body: JSON.stringify({
        user_id: userId,
        daily_token_quota: nextQuota,
      }),
    });

    if (res.status === 401) {
      if (typeof setTrackerAdminKey === "function") setTrackerAdminKey("");
      closeQuotaModal();
      if (typeof showAdminAuthModal === "function") {
        showAdminAuthModal("Session expired or invalid admin key.");
      }
      return;
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (statusEl) {
        statusEl.textContent = data.detail || `Failed to save quota (HTTP ${res.status}).`;
      }
      return;
    }

    if (statusEl) {
      statusEl.textContent = `Updated ${userId} daily quota to ${nextQuota.toLocaleString()} tokens.`;
    }
    showToast(`Quota updated for ${userId}`);
    await refreshTracker(false);
    renderQuotaModalContent();
  } catch (err) {
    console.error("Failed to save quota:", err);
    if (statusEl) statusEl.textContent = "Could not reach Tracker API.";
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
}

async function openQuotaModal() {
  const adminKey = typeof getTrackerAdminKey === "function" ? getTrackerAdminKey() : "";
  if (TRACKER_CONFIG.USE_LIVE_API && !adminKey) {
    if (typeof showAdminAuthModal === "function") {
      showAdminAuthModal("Unlock admin access to view & edit AI quotas.");
    }
    return;
  }

  const modal = document.getElementById("quotaModal");
  const statusEl = document.getElementById("quotaModalStatus");
  if (!modal) return;

  if (statusEl) {
    statusEl.textContent = TRACKER_CONFIG.USE_LIVE_API ? "Loading AI usage..." : "";
  }

  const sidebar = document.getElementById("tracker-sidebar");
  const backdrop = document.getElementById("tracker-sidebar-backdrop");
  if (sidebar) sidebar.classList.remove("open");
  if (backdrop) backdrop.classList.add("hidden");

  modal.scrollTop = 0;
  modal.style.display = "flex";
  modal.classList.add("open");
  document.body.style.overflow = "hidden";

  if (TRACKER_CONFIG.USE_LIVE_API) {
    await refreshTracker(false);
    if (statusEl && statusEl.textContent === "Loading AI usage...") {
      statusEl.textContent = "";
    }
  }
  renderQuotaModalContent();
}

function closeQuotaModal() {
  const modal = document.getElementById("quotaModal");
  if (modal) {
    modal.classList.remove("open");
    modal.style.display = "none";
  }
  document.body.style.overflow = "";
}

document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("quotaModal");
  document.getElementById("openQuotaModalBtn")?.addEventListener("click", openQuotaModal);
  document.getElementById("backQuotaModalBtn")?.addEventListener("click", closeQuotaModal);
  document.getElementById("cancelQuotaModalBtn")?.addEventListener("click", closeQuotaModal);

  document.getElementById("closeQuotaModalBtn")?.addEventListener("click", closeQuotaModal);
  document.getElementById("doneQuotaModalBtn")?.addEventListener("click", closeQuotaModal);
  document.getElementById("refreshQuotaModalBtn")?.addEventListener("click", async () => {
    await refreshTracker(false);
    renderQuotaModalContent();
  });
  document
    .getElementById("quotaSearchInput")
    ?.addEventListener("input", renderQuotaModalContent);

  document.getElementById("quotaUserList")?.addEventListener("click", (e) => {
    const saveBtn = e.target.closest("[data-save-quota]");
    if (!saveBtn) return;
    handleSaveUserQuota(saveBtn.dataset.saveQuota, saveBtn);
  });

  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeQuotaModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal?.classList.contains("open")) {
      closeQuotaModal();
    }
  });
});

// ==========================================
// EVENT LISTENERS
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {
  document
    .getElementById("simulateSignupBtn")
    .addEventListener("click", simulateNewUser);

  document
    .getElementById("refreshTrackerBtn")
    .addEventListener("click", () => refreshTracker(true));

  document
    .getElementById("searchInput")
    .addEventListener("input", renderUsers);

  document.getElementById("filterGroup").addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-btn");
    if (!btn) return;
    currentFilter = btn.dataset.filter;
    document
      .querySelectorAll(".filter-btn")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderUsers();
  });

  document.getElementById("userList").addEventListener("click", (e) => {
    const actionBtn = e.target.closest("button[data-action]");
    if (!actionBtn) return;
    openActionModal(actionBtn.dataset.userId, actionBtn.dataset.action);
  });

  document
    .getElementById("modalCancelBtn")
    .addEventListener("click", closeModal);

  document
    .getElementById("modalConfirmBtn")
    .addEventListener("click", executeModalAction);

  await refreshTracker(false);
  connectTrackerStream();
  startTrackerAutoRefresh();
});
