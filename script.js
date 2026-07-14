

// --- Default Mock Data Seeding (Local Storage Engine) ---
const DEFAULT_TICKETS = [
  {
    id: "TKT-1042",
    fullName: "Sarah Jenkins",
    email: "sjenkins@wearview.edu",
    location: "Room 204 (Science Lab)",
    category: "Smartboard / Projector",
    description: "The interactive projector turns on but displays 'No Signal' after connecting the HDMI cable. Needed for afternoon chemistry labs.",
    priority: "High",
    status: "Pending",
    createdAt: "2026-07-13T08:30:00.000Z"
  },
  {
    id: "TKT-1043",
    fullName: "Frank Miller",
    email: "fmiller@wearview.edu",
    location: "Main Staff Room",
    category: "Printers & Photocopiers",
    description: "The primary copier has a double paper jam in Tray 2. Screen shows error code E-04. Tried clearing it but the message persists.",
    priority: "Medium",
    status: "Completed",
    createdAt: "2026-07-12T14:15:00.000Z"
  },
  {
    id: "TKT-1044",
    fullName: "Robert Davis",
    email: "rdavis@wearview.edu",
    location: "Academy Library",
    category: "Network / WiFi Internet",
    description: "Students report that the 'WearView-Student' WiFi network keeps dropping connection every 5-10 minutes on laptops.",
    priority: "Low",
    status: "Pending",
    createdAt: "2026-07-13T09:00:00.000Z"
  },
  {
    id: "TKT-1045",
    fullName: "Alice Cooper",
    email: "acooper@wearview.edu",
    location: "Room 102",
    category: "Hardware (PC, Laptop, iPad)",
    description: "Three classroom iPads are locked on the guided access passcode screen and cannot be unlocked for student readings.",
    priority: "Medium",
    status: "Pending",
    createdAt: "2026-07-13T10:10:00.000Z"
  }
];

// --- App State ---
let state = {
  currentUser: null,
  tickets: [],
  activeFilter: "all" // "all", "pending", "completed"
};

// --- DOM Elements Cache ---
const views = {
  login: document.getElementById("login-view"),
  teacher: document.getElementById("teacher-view"),
  tech: document.getElementById("tech-view")
};

const forms = {
  login: document.getElementById("login-form"),
  issue: document.getElementById("issue-form")
};

const headerNav = document.getElementById("header-nav");
const displayUserName = document.getElementById("display-user-name");
const displayUserRole = document.getElementById("display-user-role");
const avatarChar = document.getElementById("avatar-char");
const logoutBtn = document.getElementById("logout-btn");
const toast = document.getElementById("toast");
const toastMessage = document.getElementById("toast-message");

// --- Initialization ---
document.addEventListener("DOMContentLoaded", () => {
  initStorage();
  checkSession();
  setupEventListeners();
});

// Seed tickets into LocalStorage if empty
function initStorage() {
  const stored = localStorage.getItem("wearview_tickets");
  if (!stored) {
    localStorage.setItem("wearview_tickets", JSON.stringify(DEFAULT_TICKETS));
    state.tickets = [...DEFAULT_TICKETS];
  } else {
    try {
      state.tickets = JSON.parse(stored);
    } catch (e) {
      console.error("Corrupted local storage data. Resetting...", e);
      localStorage.setItem("wearview_tickets", JSON.stringify(DEFAULT_TICKETS));
      state.tickets = [...DEFAULT_TICKETS];
    }
  }
}

// Restore user session if saved
function checkSession() {
  const session = localStorage.getItem("wearview_session");
  if (session) {
    try {
      state.currentUser = JSON.parse(session);
      applyUserSessionUI();
    } catch (e) {
      localStorage.removeItem("wearview_session");
    }
  } else {
    showView("login");
  }
}

// --- Event Listeners Binding ---
function setupEventListeners() {
  // Login Tab switching
  const tabStaff = document.getElementById("tab-staff");
  const tabTech = document.getElementById("tab-tech");
  
  tabStaff.addEventListener("click", () => switchLoginTab("staff"));
  tabTech.addEventListener("click", () => switchLoginTab("technician"));

  // Form submits
  forms.login.addEventListener("submit", handleLogin);
  forms.issue.addEventListener("submit", handleIssueSubmit);

  // Quick autofills
  document.getElementById("autofill-staff").addEventListener("click", () => autofillCredentials("staffmember", "letmein!123", "staff"));
  document.getElementById("autofill-tech").addEventListener("click", () => autofillCredentials("admin", "heretohelp!456", "technician"));

  // Logout trigger
  logoutBtn.addEventListener("click", handleLogout);

  // Technician Dashboard Filters
  const filterBtns = document.querySelectorAll(".filter-btn");
  filterBtns.forEach(btn => {
    btn.addEventListener("click", (e) => {
      filterBtns.forEach(b => b.classList.remove("active"));
      e.currentTarget.classList.add("active");
      state.activeFilter = e.currentTarget.dataset.filter;
      renderTechDashboard();
    });
  });

  // Reset/Restore default tickets
  const resetBtn = document.getElementById("reset-tickets-btn");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      if (confirm("Are you sure you want to reset and restore the default demo tickets? All updates will be overwritten.")) {
        localStorage.setItem("wearview_tickets", JSON.stringify(DEFAULT_TICKETS));
        state.tickets = [...DEFAULT_TICKETS];
        renderTechDashboard();
        showToast("Demo data successfully reset!", "success");
      }
    });
  }
  
  // Custom Validation Watchers (Clear errors as user types)
  const fields = ['username', 'password', 'fullName', 'email', 'location', 'category', 'description'];
  fields.forEach(fieldId => {
    const input = document.getElementById(fieldId);
    if (input) {
      input.addEventListener("input", () => clearFieldError(fieldId));
      if (input.tagName === "SELECT") {
        input.addEventListener("change", () => clearFieldError(fieldId));
      }
    }
  });
}

// --- Authentication Controllers ---
let activeLoginRole = "staff"; // tracking selected tab

function switchLoginTab(role) {
  activeLoginRole = role;
  const staffBtn = document.getElementById("tab-staff");
  const techBtn = document.getElementById("tab-tech");
  
  if (role === "staff") {
    staffBtn.classList.add("active");
    staffBtn.setAttribute("aria-selected", "true");
    techBtn.classList.remove("active");
    techBtn.setAttribute("aria-selected", "false");
  } else {
    techBtn.classList.add("active");
    techBtn.setAttribute("aria-selected", "true");
    staffBtn.classList.remove("active");
    staffBtn.setAttribute("aria-selected", "false");
  }
  
  // Clear any existing validations
  clearFieldError("username");
  clearFieldError("password");
  document.getElementById("login-general-error").textContent = "";
  document.getElementById("login-general-error").classList.remove("visible");
}

function autofillCredentials(username, password, role) {
  switchLoginTab(role);
  document.getElementById("username").value = username;
  document.getElementById("password").value = password;
  clearFieldError("username");
  clearFieldError("password");
}

function handleLogin(e) {
  e.preventDefault();
  
  const usernameInput = document.getElementById("username");
  const passwordInput = document.getElementById("password");
  const generalError = document.getElementById("login-general-error");
  
  const username = usernameInput.value.trim();
  const password = passwordInput.value;
  
  let hasError = false;
  
  if (!username) {
    setFieldError("username", "Username is required.");
    hasError = true;
  }
  
  if (!password) {
    setFieldError("password", "Password is required.");
    hasError = true;
  }
  
  if (hasError) return;

  // Validate credentials against requirements
  if (activeLoginRole === "staff") {
    if (username === "staffmember" && password === "letmein!123") {
      state.currentUser = {
        username: "staffmember",
        name: "Sarah Jenkins",
        role: "staff"
      };
    }
  } else if (activeLoginRole === "technician") {
    if (username === "admin" && password === "heretohelp!456") {
      state.currentUser = {
        username: "admin",
        name: "Support Tech",
        role: "technician"
      };
    }
  }

  if (state.currentUser) {
    // Save session
    localStorage.setItem("wearview_session", JSON.stringify(state.currentUser));
    applyUserSessionUI();
    showToast(`Welcome back, ${state.currentUser.name}!`, "success");
    
    // Clear forms
    forms.login.reset();
  } else {
    generalError.textContent = "Invalid username or password for the selected portal.";
    generalError.classList.add("visible");
    usernameInput.classList.add("input-error");
    passwordInput.classList.add("input-error");
  }
}

function handleLogout() {
  localStorage.removeItem("wearview_session");
  state.currentUser = null;
  
  // Update header nav layout
  headerNav.classList.add("hidden");
  
  // Transition back to login
  showView("login");
  showToast("Logged out successfully.", "success");
}

// --- View Router ---
function showView(viewName) {
  // Hide all panels
  Object.keys(views).forEach(key => {
    views[key].classList.add("hidden");
  });
  
  // Show target panel
  views[viewName].classList.remove("hidden");
}

function applyUserSessionUI() {
  if (!state.currentUser) return;
  
  // Set navbar user data
  displayUserName.textContent = state.currentUser.name;
  displayUserRole.textContent = state.currentUser.role === "technician" ? "IT Operations Technician" : "Teacher / Staff Member";
  avatarChar.textContent = state.currentUser.name.charAt(0);
  
  headerNav.classList.remove("hidden");
  
  if (state.currentUser.role === "staff") {
    showView("teacher");
    
    // Pre-fill submission form with user values to look premium
    document.getElementById("fullName").value = state.currentUser.name;
    document.getElementById("email").value = "sjenkins@wearview.edu";
    
    renderTeacherTickets();
  } else if (state.currentUser.role === "technician") {
    showView("tech");
    renderTechDashboard();
  }
}

// --- Issue Form & Validation Logic ---
function handleIssueSubmit(e) {
  e.preventDefault();
  
  const fullNameField = document.getElementById("fullName");
  const emailField = document.getElementById("email");
  const locationField = document.getElementById("location");
  const categoryField = document.getElementById("category");
  const descriptionField = document.getElementById("description");
  const priorityRadio = document.querySelector('input[name="priority"]:checked');

  let isValid = true;

  // 1. Full name validation
  if (!fullNameField.value.trim()) {
    setFieldError("fullName", "Please enter your full name.");
    isValid = false;
  }

  // 2. Email format validation
  const emailVal = emailField.value.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailVal) {
    setFieldError("email", "Email address is required.");
    isValid = false;
  } else if (!emailRegex.test(emailVal)) {
    setFieldError("email", "Please provide a valid school email address.");
    isValid = false;
  }

  // 3. Location validation
  if (!locationField.value.trim()) {
    setFieldError("location", "Please state the classroom or location.");
    isValid = false;
  }

  // 4. Category selection validation
  if (!categoryField.value) {
    setFieldError("category", "Select a relevant category for the problem.");
    isValid = false;
  }

  // 5. Description validation
  const descVal = descriptionField.value.trim();
  if (!descVal) {
    setFieldError("description", "A description of the technical issue is required.");
    isValid = false;
  } else if (descVal.length < 10) {
    setFieldError("description", "Please provide a more detailed description (at least 10 characters).");
    isValid = false;
  }

  if (!isValid) return;

  // Construct new ticket object
  const newTicket = {
    id: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
    fullName: fullNameField.value.trim(),
    email: emailField.value.trim(),
    location: locationField.value.trim(),
    category: categoryField.value,
    description: descVal,
    priority: priorityRadio ? priorityRadio.value : "Low",
    status: "Pending",
    createdAt: new Date().toISOString()
  };

  // Prepend to tickets array and persist
  state.tickets.unshift(newTicket);
  localStorage.setItem("wearview_tickets", JSON.stringify(state.tickets));

  // Success outputs
  showToast("Support ticket submitted successfully!", "success");
  
  // Clean form but preserve reporter name and email for repeat submissions
  descriptionField.value = "";
  locationField.value = "";
  categoryField.value = "";
  document.getElementById("priority-low").checked = true;
  
  // Update views
  renderTeacherTickets();
}

// Validation Error UI Handlers
function setFieldError(fieldId, errorMessage) {
  const inputEl = document.getElementById(fieldId);
  const errorEl = document.getElementById(`${fieldId}-error`);
  
  if (inputEl && errorEl) {
    inputEl.classList.add("input-error");
    errorEl.textContent = errorMessage;
    errorEl.classList.add("visible");
  }
}

function clearFieldError(fieldId) {
  const inputEl = document.getElementById(fieldId);
  const errorEl = document.getElementById(`${fieldId}-error`);
  
  if (inputEl && errorEl) {
    inputEl.classList.remove("input-error");
    errorEl.textContent = "";
    errorEl.classList.remove("visible");
  }
}

// --- View Renders (Data binding) ---

// Render Teacher / User ticket list
function renderTeacherTickets() {
  const container = document.getElementById("my-tickets-container");
  const countBadge = document.getElementById("my-tickets-count");
  
  // Get only current staff email submissions to display relevant history
  const staffEmail = "sjenkins@wearview.edu";
  const userTickets = state.tickets.filter(t => t.email.toLowerCase() === staffEmail.toLowerCase());
  
  countBadge.textContent = `${userTickets.length} Ticket${userTickets.length !== 1 ? 's' : ''}`;
  
  if (userTickets.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" width="48" height="48">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
        </svg>
        <p>No issues logged under your email yet.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = userTickets.map(ticket => {
    const formattedDate = new Date(ticket.createdAt).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const priorityClass = `priority-${ticket.priority.toLowerCase()}`;
    const statusClass = `status-${ticket.status.toLowerCase()}`;
    const statusLabel = ticket.status === "Completed" ? "Completed" : "Incomplete";

    return `
      <article class="ticket-item" aria-labelledby="tkt-title-${ticket.id}">
        <div class="ticket-item-header">
          <h3 id="tkt-title-${ticket.id}">${ticket.id}: ${escapeHTML(ticket.category)}</h3>
          <span class="badge ${priorityClass}">${ticket.priority}</span>
        </div>
        <p class="ticket-item-desc">${escapeHTML(ticket.description)}</p>
        <div class="ticket-item-footer">
          <div class="ticket-item-meta">
            <span class="ticket-meta-location">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" width="12" height="12">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              ${escapeHTML(ticket.location)}
            </span>
            <span>${formattedDate}</span>
          </div>
          <span class="badge ${statusClass}">${statusLabel}</span>
        </div>
      </article>
    `;
  }).join('');
}

// Render Tech Dashboard view
function renderTechDashboard() {
  const container = document.getElementById("tech-tickets-container");
  
  // Calculate Statistics
  const totalCount = state.tickets.length;
  const pendingCount = state.tickets.filter(t => t.status === "Pending").length;
  const completedCount = state.tickets.filter(t => t.status === "Completed").length;

  // Bind statistics DOM
  document.getElementById("stat-total").textContent = totalCount;
  document.getElementById("stat-pending").textContent = pendingCount;
  document.getElementById("stat-completed").textContent = completedCount;
  
  // Filter tab text values updates
  document.getElementById("count-pending-tab").textContent = pendingCount;
  document.getElementById("count-completed-tab").textContent = completedCount;

  // Filter list data
  let filteredTickets = [...state.tickets];
  if (state.activeFilter === "pending") {
    filteredTickets = filteredTickets.filter(t => t.status === "Pending");
  } else if (state.activeFilter === "completed") {
    filteredTickets = filteredTickets.filter(t => t.status === "Completed");
  }

  if (filteredTickets.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" width="48" height="48">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p>No tickets fit the selected filter category.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filteredTickets.map(ticket => {
    const priorityClass = `priority-${ticket.priority.toLowerCase()}`;
    const statusClass = `status-${ticket.status.toLowerCase()}`;
    const statusLabel = ticket.status === "Completed" ? "Completed" : "Incomplete";
    
    // Toggle action attributes
    const nextStatus = ticket.status === "Completed" ? "Incomplete" : "Completed";
    const nextStatusBtnLabel = ticket.status === "Completed" ? "Mark Incomplete" : "Mark Complete";
    const nextStatusBtnClass = ticket.status === "Completed" ? "to-pending" : "to-complete";
    
    // Checkmark/Redo svg icons for status button
    const actionButtonIcon = ticket.status === "Completed" 
      ? `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" width="14" height="14"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H18.2" /></svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" width="14" height="14"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>`;

    return `
      <div class="ticket-row" id="row-${ticket.id}" data-status="${ticket.status}">
        <div class="col-details">
          <h4>${ticket.id}: ${escapeHTML(ticket.category)}</h4>
          <p title="${escapeHTML(ticket.description)}">${escapeHTML(ticket.description)}</p>
        </div>
        
        <div class="col-contact" data-label="Reporter">
          <span class="contact-name">${escapeHTML(ticket.fullName)}</span>
          <span class="contact-email">${escapeHTML(ticket.email)}</span>
        </div>
        
        <div class="col-text" data-label="Category">
          <span>${escapeHTML(ticket.category)}</span>
        </div>
        
        <div class="col-text" data-label="Location">
          <span>${escapeHTML(ticket.location)}</span>
        </div>
        
        <div data-label="Priority">
          <span class="badge ${priorityClass}">${ticket.priority}</span>
        </div>
        
        <div data-label="Status">
          <span class="badge ${statusClass}">${statusLabel}</span>
        </div>
        
        <div class="row-actions-group">
          <button class="btn-status-toggle ${nextStatusBtnClass}" 
                  onclick="toggleTicketStatus('${ticket.id}', '${nextStatus}')"
                  title="${nextStatusBtnLabel} support ticket">
            ${actionButtonIcon}
            <span>${nextStatusBtnLabel}</span>
          </button>
          
          <button class="btn-row-action" 
                  onclick="deleteTicket('${ticket.id}')"
                  title="Delete ticket permanently">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" width="14" height="14">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

// --- Ticket Management Actions (Global functions accessed via onclick) ---

window.toggleTicketStatus = function(ticketId, newStatus) {
  const ticketIndex = state.tickets.findIndex(t => t.id === ticketId);
  if (ticketIndex === -1) return;

  // Add a nice visual flash trigger highlight class in CSS before refreshing view
  const rowElement = document.getElementById(`row-${ticketId}`);
  if (rowElement) {
    rowElement.classList.add("fade-complete-toggle");
  }

  // Update status in state and localStorage
  state.tickets[ticketIndex].status = newStatus;
  localStorage.setItem("wearview_tickets", JSON.stringify(state.tickets));

  // Delay re-render briefly to allow visual animation transition to complete
  setTimeout(() => {
    renderTechDashboard();
    const actionWord = newStatus === "Completed" ? "resolved" : "reopened";
    showToast(`Ticket ${ticketId} marked as ${actionWord}!`, "success");
  }, 350);
};

window.deleteTicket = function(ticketId) {
  if (!confirm(`Are you sure you want to permanently delete ticket ${ticketId}?`)) return;
  
  state.tickets = state.tickets.filter(t => t.id !== ticketId);
  localStorage.setItem("wearview_tickets", JSON.stringify(state.tickets));
  
  renderTechDashboard();
  showToast(`Ticket ${ticketId} deleted successfully.`, "error");
};

// --- Toast Alert Notification System ---
let toastTimeout;
function showToast(message, type = "success") {
  clearTimeout(toastTimeout);
  
  toastMessage.textContent = message;
  
  // Set style role class
  if (type === "error") {
    toast.classList.add("error");
  } else {
    toast.classList.remove("error");
  }
  
  toast.classList.remove("hidden");
  
  toastTimeout = setTimeout(() => {
    toast.classList.add("hidden");
  }, 4000);
}

// --- Utilities ---
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}
