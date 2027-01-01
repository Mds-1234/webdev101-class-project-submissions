const STORAGE_KEY = "task_manager_app_data_v1";
const ALLOWED_PRIORITIES = ["High", "Medium", "Low"];

const projectForm = document.getElementById("project-form");
const projectNameInput = document.getElementById("project-name-input");
const projectError = document.getElementById("project-error");
const projectListEl = document.getElementById("project-list");
const projectCountEl = document.getElementById("project-count");
const noProjectsMsg = document.getElementById("no-projects-msg");

const activeProjectTitle = document.getElementById("active-project-title");
const completionSummaryEl = document.getElementById("completion-summary");
const renameProjectBtn = document.getElementById("rename-project-btn");
const deleteProjectBtn = document.getElementById("delete-project-btn");
const newTicketBtn = document.getElementById("new-ticket-btn");

const searchInput = document.getElementById("search-input");
const priorityFilter = document.getElementById("priority-filter");
const ticketCountEl = document.getElementById("ticket-count");
const emptyStateEl = document.getElementById("empty-state");
const emptyStateText = document.getElementById("empty-state-text");
const ticketListEl = document.getElementById("ticket-list");

const ticketModal = document.getElementById("ticket-modal");
const modalHeading = document.getElementById("modal-heading");
const closeModalBtn = document.getElementById("close-modal-btn");
const cancelModalBtn = document.getElementById("cancel-modal-btn");
const ticketForm = document.getElementById("ticket-form");
const ticketTitleInput = document.getElementById("ticket-title");
const ticketDescInput = document.getElementById("ticket-description");
const ticketPrioritySelect = document.getElementById("ticket-priority");
const submitTicketBtn = document.getElementById("submit-ticket-btn");
const titleError = document.getElementById("title-error");
const descError = document.getElementById("description-error");
const priorityError = document.getElementById("priority-error");
const formGeneralError = document.getElementById("form-general-error");

const renameModal = document.getElementById("rename-modal");
const renameForm = document.getElementById("rename-form");
const renameProjectInput = document.getElementById("rename-project-input");
const renameError = document.getElementById("rename-error");
const closeRenameBtn = document.getElementById("close-rename-btn");
const cancelRenameBtn = document.getElementById("cancel-rename-btn");

let projects = [];
let activeProjectId = null;
let nextProjectId = 1;
let nextTicketId = 1;
let editingTicketId = null;

function saveToStorage() {
  const payload = {
    projects,
    nextProjectId,
    nextTicketId
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function loadFromStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.projects)) {
      // ensure older tickets without a status default to Pending
      projects = parsed.projects.map((project) => ({
        id: project.id,
        name: project.name,
        tickets: Array.isArray(project.tickets)
          ? project.tickets.map((t) => ({
              id: t.id,
              title: t.title,
              description: t.description,
              priority: ALLOWED_PRIORITIES.includes(t.priority) ? t.priority : "Medium",
              status: t.status === "Completed" ? "Completed" : "Pending"
            }))
          : []
      }));
    }

    if (typeof parsed.nextProjectId === "number" && parsed.nextProjectId > 0) {
      nextProjectId = parsed.nextProjectId;
    } else {
      const maxPid = projects.reduce((max, p) => Math.max(max, Number(p.id) || 0), 0);
      nextProjectId = maxPid + 1;
    }

    if (typeof parsed.nextTicketId === "number" && parsed.nextTicketId > 0) {
      nextTicketId = parsed.nextTicketId;
    } else {
      let maxTid = 0;
      projects.forEach((p) => {
        p.tickets.forEach((t) => {
          maxTid = Math.max(maxTid, Number(t.id) || 0);
        });
      });
      nextTicketId = maxTid + 1;
    }
  } catch (err) {
    projects = [];
    nextProjectId = 1;
    nextTicketId = 1;
  }
}

function getActiveProject() {
  return projects.find((p) => p.id === activeProjectId) || null;
}

function validateProjectName(rawName, excludeProjectId = null) {
  const trimmed = rawName.trim();

  if (trimmed.length === 0) {
    return { valid: false, error: "Project name cannot be empty." };
  }
  if (trimmed.length < 3 || trimmed.length > 30) {
    return { valid: false, error: "Project name must be between 3 and 30 characters." };
  }

  const lower = trimmed.toLowerCase();
  const duplicate = projects.some(
    (p) => p.id !== excludeProjectId && p.name.toLowerCase() === lower
  );
  if (duplicate) {
    return { valid: false, error: "A project with this name already exists." };
  }

  return { valid: true, value: trimmed };
}

function clearTicketFormErrors() {
  titleError.textContent = "";
  descError.textContent = "";
  priorityError.textContent = "";
  formGeneralError.textContent = "";
}

function validateTicketForm() {
  clearTicketFormErrors();
  let isValid = true;

  if (!getActiveProject()) {
    formGeneralError.textContent = "Please select a project first.";
    return { valid: false };
  }

  const title = ticketTitleInput.value.trim();
  const description = ticketDescInput.value.trim();
  const priority = ticketPrioritySelect.value;

  if (title.length === 0) {
    titleError.textContent = "Title cannot be empty.";
    isValid = false;
  } else if (title.length < 3 || title.length > 60) {
    titleError.textContent = "Title must be between 3 and 60 characters.";
    isValid = false;
  }

  if (description.length === 0) {
    descError.textContent = "Description cannot be empty.";
    isValid = false;
  } else if (description.length < 5 || description.length > 300) {
    descError.textContent = "Description must be between 5 and 300 characters.";
    isValid = false;
  }

  if (!ALLOWED_PRIORITIES.includes(priority)) {
    priorityError.textContent = "Priority must be High, Medium, or Low.";
    isValid = false;
  }

  return { valid: isValid, title, description, priority };
}

function renderSidebar() {
  projectListEl.innerHTML = "";
  projectCountEl.textContent = projects.length;
  noProjectsMsg.classList.toggle("hidden", projects.length > 0);

  projects.forEach((project) => {
    const li = document.createElement("li");
    li.className = "project-item";
    if (project.id === activeProjectId) {
      li.classList.add("active");
    }

    const nameSpan = document.createElement("span");
    nameSpan.className = "project-item-name";
    nameSpan.textContent = project.name;

    const countSpan = document.createElement("span");
    countSpan.className = "project-item-count";
    countSpan.textContent = project.tickets.length;

    li.appendChild(nameSpan);
    li.appendChild(countSpan);

    li.addEventListener("click", () => {
      selectProject(project.id);
    });

    projectListEl.appendChild(li);
  });
}

function selectProject(projectId) {
  if (activeProjectId !== projectId) {
    activeProjectId = projectId;
    searchInput.value = "";
    priorityFilter.value = "All";
  }
  renderSidebar();
  renderWorkspace();
}

function renderCompletionSummary(project) {
  if (!project) {
    completionSummaryEl.textContent = "";
    return;
  }
  const total = project.tickets.length;
  const completed = project.tickets.filter((t) => t.status === "Completed").length;
  completionSummaryEl.textContent = `${completed} of ${total} tickets completed`;
}

function getFilteredTickets(project) {
  const query = searchInput.value.trim().toLowerCase();
  const selectedPriority = priorityFilter.value;

  return project.tickets.filter((ticket) => {
    const matchesPriority =
      selectedPriority === "All" || ticket.priority === selectedPriority;

    const matchesSearch =
      query === "" ||
      ticket.title.toLowerCase().includes(query) ||
      ticket.description.toLowerCase().includes(query);

    return matchesPriority && matchesSearch;
  });
}

function createTicketCard(ticket) {
  const status = ticket.status === "Completed" ? "Completed" : "Pending";
  const priorityClass = `priority-${ticket.priority.toLowerCase()}`;

  const card = document.createElement("article");
  card.className = `ticket-card ${priorityClass}`;
  if (status === "Completed") {
    card.classList.add("is-completed");
  }

  const topRow = document.createElement("div");
  topRow.className = "ticket-card-top";

  const idSpan = document.createElement("span");
  idSpan.className = "ticket-id";
  idSpan.textContent = `#${ticket.id}`;

  const badges = document.createElement("div");
  badges.className = "ticket-badges";

  const priorityBadge = document.createElement("span");
  priorityBadge.className = `priority-badge ${priorityClass}`;
  priorityBadge.textContent = ticket.priority;

  const statusBadge = document.createElement("span");
  statusBadge.className = `status-badge ${status === "Completed" ? "status-completed" : "status-pending"}`;
  statusBadge.textContent = status;

  badges.appendChild(priorityBadge);
  badges.appendChild(statusBadge);
  topRow.appendChild(idSpan);
  topRow.appendChild(badges);

  const titleEl = document.createElement("h3");
  titleEl.className = "ticket-title";
  titleEl.textContent = ticket.title;

  const descEl = document.createElement("p");
  descEl.className = "ticket-desc";
  descEl.textContent = ticket.description;

  const footer = document.createElement("div");
  footer.className = "ticket-card-footer";

  const toggleLabel = document.createElement("label");
  toggleLabel.className = "complete-toggle";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = status === "Completed";
  checkbox.addEventListener("change", () => {
    toggleTicketStatus(ticket.id);
  });

  const toggleText = document.createElement("span");
  toggleText.textContent = status === "Completed" ? "Completed" : "Mark done";

  toggleLabel.appendChild(checkbox);
  toggleLabel.appendChild(toggleText);

  const actions = document.createElement("div");
  actions.className = "ticket-actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "btn btn-secondary btn-sm";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", () => {
    openEditTicketModal(ticket);
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn btn-danger-outline btn-sm";
  deleteBtn.textContent = "Delete";
  deleteBtn.addEventListener("click", () => {
    deleteTicket(ticket.id);
  });

  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  footer.appendChild(toggleLabel);
  footer.appendChild(actions);

  card.appendChild(topRow);
  card.appendChild(titleEl);
  card.appendChild(descEl);
  card.appendChild(footer);

  return card;
}

function renderWorkspace() {
  const project = getActiveProject();
  const hasProject = project !== null;

  newTicketBtn.disabled = !hasProject;
  renameProjectBtn.disabled = !hasProject;
  deleteProjectBtn.disabled = !hasProject;
  searchInput.disabled = !hasProject;
  priorityFilter.disabled = !hasProject;

  ticketListEl.innerHTML = "";

  if (!hasProject) {
    activeProjectTitle.textContent = "Select a project";
    completionSummaryEl.textContent = "";
    ticketCountEl.textContent = "";
    emptyStateEl.classList.remove("hidden");
    emptyStateText.textContent =
      "Select a project from the sidebar or create a new one to view and manage tickets.";
    return;
  }

  activeProjectTitle.textContent = project.name;
  renderCompletionSummary(project);

  const totalTickets = project.tickets.length;
  const visibleTickets = getFilteredTickets(project);

  if (totalTickets === 0) {
    ticketCountEl.textContent = "Showing 0 of 0 tickets";
    emptyStateEl.classList.remove("hidden");
    emptyStateText.textContent =
      "No tickets in this project yet. Click '+ New Ticket' to add one.";
    return;
  }

  ticketCountEl.textContent = `Showing ${visibleTickets.length} of ${totalTickets} tickets`;

  if (visibleTickets.length === 0) {
    emptyStateEl.classList.remove("hidden");
    emptyStateText.textContent = "No matching tickets found";
    return;
  }

  emptyStateEl.classList.add("hidden");
  visibleTickets.forEach((ticket) => {
    ticketListEl.appendChild(createTicketCard(ticket));
  });
}

function openCreateTicketModal() {
  if (!getActiveProject()) return;
  editingTicketId = null;
  modalHeading.textContent = "Create Ticket";
  submitTicketBtn.textContent = "Create Ticket";
  ticketForm.reset();
  ticketPrioritySelect.value = "Medium";
  clearTicketFormErrors();
  ticketModal.classList.remove("hidden");
  ticketTitleInput.focus();
}

function openEditTicketModal(ticket) {
  editingTicketId = ticket.id;
  modalHeading.textContent = "Edit ticket";
  submitTicketBtn.textContent = "Save changes";
  ticketTitleInput.value = ticket.title;
  ticketDescInput.value = ticket.description;
  ticketPrioritySelect.value = ticket.priority;
  clearTicketFormErrors();
  ticketModal.classList.remove("hidden");
  ticketTitleInput.focus();
}

function closeTicketModal() {
  editingTicketId = null;
  modalHeading.textContent = "Create Ticket";
  submitTicketBtn.textContent = "Create Ticket";
  ticketForm.reset();
  ticketPrioritySelect.value = "Medium";
  clearTicketFormErrors();
  ticketModal.classList.add("hidden");
}

function openRenameModal() {
  const project = getActiveProject();
  if (!project) return;
  renameError.textContent = "";
  renameProjectInput.value = project.name;
  renameModal.classList.remove("hidden");
  renameProjectInput.focus();
  renameProjectInput.select();
}

function closeRenameModal() {
  renameError.textContent = "";
  renameForm.reset();
  renameModal.classList.add("hidden");
}

function toggleTicketStatus(ticketId) {
  const project = getActiveProject();
  if (!project) return;
  const ticket = project.tickets.find((t) => t.id === ticketId);
  if (!ticket) return;

  ticket.status = ticket.status === "Completed" ? "Pending" : "Completed";
  saveToStorage();
  renderWorkspace();
}

function deleteTicket(ticketId) {
  const project = getActiveProject();
  if (!project) return;
  const ticket = project.tickets.find((t) => t.id === ticketId);
  if (!ticket) return;

  const confirmed = window.confirm(`Delete ticket "#${ticket.id} - ${ticket.title}"?`);
  if (!confirmed) return;

  project.tickets = project.tickets.filter((t) => t.id !== ticketId);
  saveToStorage();
  renderSidebar();
  renderWorkspace();
}

function deleteActiveProject() {
  const project = getActiveProject();
  if (!project) return;

  const confirmed = window.confirm(
    `Delete project "${project.name}"? All tickets inside this project (${project.tickets.length}) will also be permanently deleted.`
  );
  if (!confirmed) return;

  projects = projects.filter((p) => p.id !== project.id);
  activeProjectId = null;
  searchInput.value = "";
  priorityFilter.value = "All";

  saveToStorage();
  renderSidebar();
  renderWorkspace();
}

projectForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const result = validateProjectName(projectNameInput.value);

  if (!result.valid) {
    projectError.textContent = result.error;
    return;
  }

  const newProject = {
    id: nextProjectId++,
    name: result.value,
    tickets: []
  };

  projects.push(newProject);
  projectNameInput.value = "";
  projectError.textContent = "";

  saveToStorage();
  selectProject(newProject.id);
});

ticketForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const result = validateTicketForm();
  if (!result.valid) return;

  const project = getActiveProject();
  if (!project) return;

  if (editingTicketId !== null) {
    const ticket = project.tickets.find((t) => t.id === editingTicketId);
    if (ticket) {
      ticket.title = result.title;
      ticket.description = result.description;
      ticket.priority = result.priority;
    }
  } else {
    project.tickets.push({
      id: nextTicketId++,
      title: result.title,
      description: result.description,
      priority: result.priority,
      status: "Pending"
    });
  }

  saveToStorage();
  closeTicketModal();
  renderSidebar();
  renderWorkspace();
});

renameForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const project = getActiveProject();
  if (!project) return;

  const result = validateProjectName(renameProjectInput.value, project.id);
  if (!result.valid) {
    renameError.textContent = result.error;
    return;
  }

  project.name = result.value;
  saveToStorage();
  closeRenameModal();
  renderSidebar();
  renderWorkspace();
});

newTicketBtn.addEventListener("click", openCreateTicketModal);
closeModalBtn.addEventListener("click", closeTicketModal);
cancelModalBtn.addEventListener("click", closeTicketModal);

renameProjectBtn.addEventListener("click", openRenameModal);
closeRenameBtn.addEventListener("click", closeRenameModal);
cancelRenameBtn.addEventListener("click", closeRenameModal);

deleteProjectBtn.addEventListener("click", deleteActiveProject);

searchInput.addEventListener("input", renderWorkspace);
priorityFilter.addEventListener("change", renderWorkspace);

ticketModal.addEventListener("click", (e) => {
  if (e.target === ticketModal) closeTicketModal();
});

renameModal.addEventListener("click", (e) => {
  if (e.target === renameModal) closeRenameModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!ticketModal.classList.contains("hidden")) {
      closeTicketModal();
    } else if (!renameModal.classList.contains("hidden")) {
      closeRenameModal();
    }
  }
});

document.addEventListener("DOMContentLoaded", () => {
  loadFromStorage();
  renderSidebar();
  renderWorkspace();
});
