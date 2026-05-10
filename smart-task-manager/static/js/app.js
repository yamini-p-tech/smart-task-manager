// ─── State ───────────────────────────────────
let tasks = [];
let analytics = {};
let editingTaskId = null;

// ─── WebSocket ───────────────────────────────
const socket = io("/ws");

socket.on("connect", () => {
  document.getElementById("wsStatus").innerHTML =
    '<span class="ws-dot"></span> Live';
});

socket.on("disconnect", () => {
  document.getElementById("wsStatus").innerHTML =
    '<span class="ws-dot" style="background:var(--accent-2)"></span> Offline';
});

socket.on("task_added", (task) => {
  showNotif(`✅ New task added: "${task.title}"`);
  loadTasks();
  loadAnalytics();
});

socket.on("task_updated", (task) => {
  showNotif(`✏️ Task updated: "${task.title}"`);
  loadTasks();
  loadAnalytics();
});

socket.on("task_deleted", (data) => {
  showNotif(`🗑️ Task deleted`);
  loadTasks();
  loadAnalytics();
});

// ─── Navigation ──────────────────────────────
document.querySelectorAll(".nav-item").forEach(item => {
  item.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
    item.classList.add("active");
    const view = item.dataset.view;
    document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
    document.getElementById(`view-${view}`).classList.add("active");
    const titles = { dashboard: "Dashboard", tasks: "Tasks", analytics: "Analytics" };
    document.getElementById("pageTitle").textContent = titles[view] || view;
    if (view === "tasks") renderTasks();
    if (view === "analytics") renderAnalyticsView();
  });
});

// ─── Filters ─────────────────────────────────
document.getElementById("filterStatus").addEventListener("change", renderTasks);
document.getElementById("filterPriority").addEventListener("change", renderTasks);

// ─── Modal Controls ──────────────────────────
const modal = document.getElementById("taskModal");

document.getElementById("addTaskBtn").addEventListener("click", openAddModal);
document.getElementById("modalClose").addEventListener("click", closeModal);
document.getElementById("modalCancelBtn").addEventListener("click", closeModal);
document.getElementById("modalOverlay").addEventListener("click", closeModal);
document.getElementById("modalSaveBtn").addEventListener("click", saveTask);

function openAddModal() {
  editingTaskId = null;
  document.getElementById("modalTitle").textContent = "New Task";
  document.getElementById("taskId").value = "";
  document.getElementById("taskTitle").value = "";
  document.getElementById("taskDesc").value = "";
  document.getElementById("taskPriority").value = "medium";
  document.getElementById("taskStatus").value = "pending";
  document.getElementById("modalError").style.display = "none";
  modal.style.display = "flex";
}

function openEditModal(task) {
  editingTaskId = task.id;
  document.getElementById("modalTitle").textContent = "Edit Task";
  document.getElementById("taskId").value = task.id;
  document.getElementById("taskTitle").value = task.title;
  document.getElementById("taskDesc").value = task.description || "";
  document.getElementById("taskPriority").value = task.priority;
  document.getElementById("taskStatus").value = task.status;
  document.getElementById("modalError").style.display = "none";
  modal.style.display = "flex";
}

function closeModal() {
  modal.style.display = "none";
}

// ─── CRUD API Calls ──────────────────────────
async function api(method, url, body) {
  const opts = {
    method,
    headers: { "Content-Type": "application/json" },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  return res.json();
}

async function loadTasks() {
  const data = await api("GET", "/api/tasks/");
  if (data.success) {
    tasks = data.tasks;
    renderTasks();
    renderRecentTasks();
  }
}

async function loadAnalytics() {
  const data = await api("GET", "/api/analytics/");
  if (data.success) {
    analytics = data.analytics;
    renderStats();
    renderRing();
    renderPriorityBars();
  }
}

async function saveTask() {
  const title = document.getElementById("taskTitle").value.trim();
  const description = document.getElementById("taskDesc").value.trim();
  const priority = document.getElementById("taskPriority").value;
  const status = document.getElementById("taskStatus").value;
  const errEl = document.getElementById("modalError");

  if (!title) {
    errEl.textContent = "Title is required.";
    errEl.style.display = "block";
    return;
  }
  errEl.style.display = "none";

  let data;
  if (editingTaskId) {
    data = await api("PUT", `/api/tasks/${editingTaskId}`, { title, description, priority, status });
  } else {
    data = await api("POST", "/api/tasks/", { title, description, priority, status });
  }

  if (data.success) {
    closeModal();
    // WebSocket will trigger refresh automatically
  } else {
    errEl.textContent = data.message || "Something went wrong.";
    errEl.style.display = "block";
  }
}

async function deleteTask(id) {
  if (!confirm("Delete this task?")) return;
  await api("DELETE", `/api/tasks/${id}`);
  // WebSocket handles refresh
}

// ─── Render Functions ─────────────────────────
function renderStats() {
  document.getElementById("statTotal").textContent = analytics.total_tasks ?? "—";
  document.getElementById("statDone").textContent = analytics.completed_tasks ?? "—";
  document.getElementById("statPending").textContent = analytics.pending_tasks ?? "—";
  document.getElementById("statProgress").textContent = analytics.in_progress_tasks ?? "—";
}

function renderRing() {
  const pct = analytics.completion_percentage ?? 0;
  const circumference = 314;
  const offset = circumference - (pct / 100) * circumference;
  document.getElementById("ringProgress").style.strokeDashoffset = offset;
  document.getElementById("ringLabel").textContent = `${pct}%`;
}

function renderPriorityBars() {
  const pb = analytics.priority_breakdown || { low: 0, medium: 0, high: 0 };
  const total = analytics.total_tasks || 1;
  const pct = (v) => Math.round((v / total) * 100);

  document.getElementById("pbarHigh").style.width = pct(pb.high) + "%";
  document.getElementById("pbarMedium").style.width = pct(pb.medium) + "%";
  document.getElementById("pbarLow").style.width = pct(pb.low) + "%";
  document.getElementById("pbarHighCount").textContent = pb.high;
  document.getElementById("pbarMediumCount").textContent = pb.medium;
  document.getElementById("pbarLowCount").textContent = pb.low;
}

function renderRecentTasks() {
  const el = document.getElementById("recentTasksList");
  const recent = [...tasks].slice(0, 5);
  if (!recent.length) {
    el.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📋</div><p>No tasks yet</p></div>`;
    return;
  }
  el.innerHTML = recent.map(t => `
    <div class="task-mini-row">
      <span>${escHtml(t.title)}</span>
      <div style="display:flex;gap:.5rem">
        <span class="badge badge--priority-${t.priority}">${t.priority}</span>
        <span class="badge badge--status-${t.status}">${fmtStatus(t.status)}</span>
      </div>
    </div>
  `).join("");
}

function renderTasks() {
  const statusFilter = document.getElementById("filterStatus").value;
  const priorityFilter = document.getElementById("filterPriority").value;

  let filtered = tasks;
  if (statusFilter) filtered = filtered.filter(t => t.status === statusFilter);
  if (priorityFilter) filtered = filtered.filter(t => t.priority === priorityFilter);

  const el = document.getElementById("tasksList");
  if (!filtered.length) {
    el.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
      <div class="empty-state-icon">📭</div>
      <p>No tasks found</p>
      <button class="btn btn--primary" style="margin-top:1rem" onclick="openAddModal()">Add your first task</button>
    </div>`;
    return;
  }

  el.innerHTML = filtered.map(t => `
    <div class="task-card">
      <div class="task-card-header">
        <div class="task-card-title">${escHtml(t.title)}</div>
        <span class="badge badge--priority-${t.priority}">${t.priority}</span>
      </div>
      ${t.description ? `<div class="task-card-desc">${escHtml(t.description)}</div>` : ""}
      <div class="task-card-footer">
        <div>
          <span class="badge badge--status-${t.status}">${fmtStatus(t.status)}</span>
          <div class="task-date" style="margin-top:.4rem">${fmtDate(t.created_at)}</div>
        </div>
        <div class="task-card-actions">
          <button class="btn btn--ghost btn--sm" onclick="openEditModal(${JSON.stringify(t).replace(/"/g, '&quot;')})">Edit</button>
          <button class="btn btn--danger btn--sm" onclick="deleteTask(${t.id})">Del</button>
        </div>
      </div>
    </div>
  `).join("");
}

function renderAnalyticsView() {
  const el = document.getElementById("analyticsGrid");
  const a = analytics;
  if (!a.total_tasks && a.total_tasks !== 0) {
    el.innerHTML = `<p style="color:var(--text-muted)">Loading analytics...</p>`;
    return;
  }
  el.innerHTML = `
    <div class="analytic-card">
      <h4>Total Tasks</h4>
      <div class="analytic-big" style="color:var(--accent)">${a.total_tasks}</div>
    </div>
    <div class="analytic-card">
      <h4>Completed</h4>
      <div class="analytic-big" style="color:var(--accent-3)">${a.completed_tasks}</div>
    </div>
    <div class="analytic-card">
      <h4>Pending</h4>
      <div class="analytic-big" style="color:var(--accent-warn)">${a.pending_tasks}</div>
    </div>
    <div class="analytic-card">
      <h4>In Progress</h4>
      <div class="analytic-big" style="color:var(--accent-2)">${a.in_progress_tasks}</div>
    </div>
    <div class="analytic-card">
      <h4>Completion Rate</h4>
      <div class="analytic-big" style="color:var(--accent)">${a.completion_percentage}%</div>
    </div>
    <div class="analytic-card">
      <h4>Avg Tasks / Day</h4>
      <div class="analytic-big" style="color:var(--text)">${a.avg_tasks_per_day}</div>
    </div>
    <div class="analytic-card">
      <h4>Priority: High</h4>
      <div class="analytic-big" style="color:var(--accent-2)">${a.priority_breakdown?.high ?? 0}</div>
    </div>
    <div class="analytic-card">
      <h4>Priority: Medium</h4>
      <div class="analytic-big" style="color:var(--accent-warn)">${a.priority_breakdown?.medium ?? 0}</div>
    </div>
    <div class="analytic-card">
      <h4>Priority: Low</h4>
      <div class="analytic-big" style="color:var(--accent-3)">${a.priority_breakdown?.low ?? 0}</div>
    </div>
  `;
}

// ─── Notification ────────────────────────────
let notifTimer;
function showNotif(msg) {
  const el = document.getElementById("notifBar");
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(notifTimer);
  notifTimer = setTimeout(() => { el.style.display = "none"; }, 4000);
}

// ─── Helpers ─────────────────────────────────
function escHtml(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

function fmtStatus(s) {
  return { pending: "Pending", in_progress: "In Progress", completed: "Completed" }[s] || s;
}

function fmtDate(iso) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// ─── Init ────────────────────────────────────
(async () => {
  await loadTasks();
  await loadAnalytics();
})();
