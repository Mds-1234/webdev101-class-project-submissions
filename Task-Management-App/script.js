const STORAGE_KEY = "taskManagerData";
let allProjects = [];
let activeProject = null;
let ticketId = 1;
let editingTicketId = null;
let isModalOpen = false;

const projectList = document.querySelector(".projects");
const projectNameInput = document.querySelector(".project-name");
const projectError = document.querySelector(".project-error");
const createProjectBtn = document.querySelector(".create-project");
const activeProjectName = document.querySelector(".active-project-name");
const ticketCount = document.querySelector(".ticket-count");
const completionSummary = document.querySelector(".completion-summary");
const emptyState = document.querySelector(".empty-state");
const ticketList = document.querySelector(".tickets");
const renameProjectBtn = document.querySelector(".rename-project-btn");
const deleteProjectBtn = document.querySelector(".delete-project-btn");
const openModalBtn = document.querySelector(".open-modal-btn");
const searchInput = document.querySelector(".search-input");
const priorityFilter = document.querySelector(".priority-filter");
const createTicketModal = document.querySelector(".create-ticket-modal");
const modalHeading = document.querySelector("#modal-heading");
const closeModalBtn = document.querySelector(".close-modal-btn");
const ticketForm = document.querySelector(".ticket-input-form");
const ticketError = document.querySelector(".ticket-error");
const submitTicketBtn = document.querySelector(".create-ticket");

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ projects: allProjects, nextTicketId: ticketId }));
}

function loadData() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;
    const data = JSON.parse(saved);
    allProjects = Array.isArray(data.projects) ? data.projects : [];
    ticketId = typeof data.nextTicketId === "number" ? data.nextTicketId : 1;
    allProjects.forEach((p) => {
        p.tickets = Array.isArray(p.tickets) ? p.tickets : [];
        p.tickets.forEach((t) => { t.completed = Boolean(t.completed); });
    });
}

function showError(el, msg) {
    el.innerText = msg;
    el.hidden = msg === "";
}

function validateProjectName(raw, ignore = null) {
    const name = raw.trim();
    if (name === "") return "Project name cannot be empty.";
    if (name.length < 3 || name.length > 30) return "Project name must be 3-30 characters.";
    const exists = allProjects.some((p) => p !== ignore && p.name.toLowerCase() === name.toLowerCase());
    return exists ? "A project with this name already exists." : "";
}

function validateTicketForm(title, desc, priority) {
    if (!activeProject) return "Please select a project first.";
    if (title === "") return "Title cannot be empty.";
    if (title.length < 3 || title.length > 60) return "Title must be 3-60 characters.";
    if (desc === "") return "Description cannot be empty.";
    if (desc.length < 5 || desc.length > 300) return "Description must be 5-300 characters.";
    if (!["high", "medium", "low"].includes(priority)) return "Priority must be High, Medium, or Low.";
    return "";
}

function setControls(enabled) {
    openModalBtn.disabled = !enabled;
    renameProjectBtn.disabled = !enabled;
    deleteProjectBtn.disabled = !enabled;
    searchInput.disabled = !enabled;
    priorityFilter.disabled = !enabled;
}

function renderProjectList() {
    projectList.innerHTML = "";
    allProjects.forEach((project) => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.innerText = project.name;
        const active = project === activeProject;
        if (active) li.classList.add("active-project");
        btn.setAttribute("aria-pressed", String(active));
        btn.addEventListener("click", () => selectProject(project));
        li.appendChild(btn);
        projectList.appendChild(li);
    });
}

createProjectBtn.addEventListener("click", () => {
    const error = validateProjectName(projectNameInput.value);
    if (error) return showError(projectError, error);
    allProjects.push({ name: projectNameInput.value.trim(), tickets: [] });
    saveData();
    renderProjectList();
    projectNameInput.value = "";
    showError(projectError, "");
});

function selectProject(project) {
    activeProject = project;
    activeProjectName.innerText = project.name;
    searchInput.value = "";
    priorityFilter.value = "all";
    setControls(true);
    renderProjectList();
    renderTickets();
}

renameProjectBtn.addEventListener("click", () => {
    if (!activeProject) return;
    const input = prompt("Enter new project name:", activeProject.name);
    if (input === null) return;
    const error = validateProjectName(input, activeProject);
    if (error) return alert(error);
    activeProject.name = input.trim();
    activeProjectName.innerText = activeProject.name;
    saveData();
    renderProjectList();
});

deleteProjectBtn.addEventListener("click", () => {
    if (!activeProject) return;
    if (!confirm(`Delete "${activeProject.name}" and all its tickets?`)) return;
    allProjects = allProjects.filter((p) => p !== activeProject);
    activeProject = null;
    saveData();
    resetWorkspace();
    renderProjectList();
});

function resetWorkspace() {
    activeProjectName.innerText = "Select a project";
    ticketCount.innerText = "No active project";
    completionSummary.hidden = true;
    searchInput.value = "";
    priorityFilter.value = "all";
    ticketList.innerHTML = "";
    emptyState.innerText = "Create or select a project to view its tickets.";
    emptyState.hidden = false;
    setControls(false);
}

function openModal(ticket = null) {
    if (!activeProject) return;
    showError(ticketError, "");
    if (ticket) {
        editingTicketId = ticket.id;
        modalHeading.innerText = "Edit ticket";
        submitTicketBtn.innerText = "Save changes";
        ticketForm.querySelector("[name='title']").value = ticket.title;
        ticketForm.querySelector("[name='description']").value = ticket.description;
        ticketForm.querySelector(`[name='priority'][value='${ticket.priority}']`).checked = true;
    } else {
        editingTicketId = null;
        modalHeading.innerText = "Create ticket";
        submitTicketBtn.innerText = "Create ticket";
        ticketForm.reset();
    }
    createTicketModal.classList.remove("close-modal");
    isModalOpen = true;
    ticketForm.querySelector("[name='title']").focus();
}

function closeModal() {
    createTicketModal.classList.add("close-modal");
    isModalOpen = false;
    editingTicketId = null;
    modalHeading.innerText = "Create ticket";
    submitTicketBtn.innerText = "Create ticket";
    showError(ticketError, "");
    ticketForm.reset();
}

openModalBtn.addEventListener("click", () => openModal());
closeModalBtn.addEventListener("click", closeModal);
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isModalOpen) closeModal();
});

ticketForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = ticketForm.querySelector("[name='title']").value.trim();
    const desc = ticketForm.querySelector("[name='description']").value.trim();
    const checked = ticketForm.querySelector("[name='priority']:checked");
    const priority = checked ? checked.value : "";
    const error = validateTicketForm(title, desc, priority);
    if (error) return showError(ticketError, error);

    if (editingTicketId !== null) {
        const t = activeProject.tickets.find((item) => item.id === editingTicketId);
        if (t) { t.title = title; t.description = desc; t.priority = priority; }
    } else {
        activeProject.tickets.push({ id: ticketId++, title, description: desc, priority, completed: false });
    }
    saveData();
    renderTickets();
    closeModal();
});

searchInput.addEventListener("input", renderTickets);
priorityFilter.addEventListener("change", renderTickets);

function createTicketNode(ticket) {
    const card = document.createElement("div");
    card.classList.add("ticket-card", "priority-" + ticket.priority);
    if (ticket.completed) card.classList.add("completed");
    card.innerHTML = `
        <div class="ticket-header"><span class="ticket-id"></span><span class="ticket-priority"></span></div>
        <h3 class="ticket-title"></h3>
        <p class="ticket-description"></p>
        <div class="ticket-actions">
            <label class="status-toggle"><input class="status-checkbox" type="checkbox" /><span class="ticket-status"></span></label>
            <button class="edit-ticket-btn secondary-btn" type="button">Edit</button>
            <button class="delete-ticket-btn" type="button">Delete</button>
        </div>
    `;
    card.querySelector(".ticket-id").innerText = "Ticket #" + ticket.id;
    card.querySelector(".ticket-title").innerText = ticket.title;
    card.querySelector(".ticket-description").innerText = ticket.description;
    card.querySelector(".ticket-priority").innerText = ticket.priority;
    const checkbox = card.querySelector(".status-checkbox");
    checkbox.checked = Boolean(ticket.completed);
    card.querySelector(".ticket-status").innerText = ticket.completed ? "Completed" : "Pending";
    checkbox.addEventListener("change", () => { ticket.completed = checkbox.checked; saveData(); renderTickets(); });
    card.querySelector(".edit-ticket-btn").addEventListener("click", () => openModal(ticket));
    card.querySelector(".delete-ticket-btn").addEventListener("click", () => {
        if (!confirm("Delete this ticket?")) return;
        activeProject.tickets = activeProject.tickets.filter((t) => t.id !== ticket.id);
        saveData();
        renderTickets();
    });
    return card;
}

function renderTickets() {
    ticketList.innerHTML = "";
    if (!activeProject) return;
    const all = activeProject.tickets;
    const done = all.filter((t) => t.completed).length;
    completionSummary.hidden = false;
    completionSummary.innerText = `${done} of ${all.length} tickets completed`;

    const query = searchInput.value.trim().toLowerCase();
    const prio = priorityFilter.value;
    const filtered = all.filter((t) =>
        (t.title.toLowerCase().includes(query) || t.description.toLowerCase().includes(query)) &&
        (prio === "all" || t.priority === prio)
    );
    ticketCount.innerText = `Showing ${filtered.length} of ${all.length} tickets`;
    emptyState.hidden = filtered.length > 0;
    if (all.length === 0) emptyState.innerText = "No tickets in this project. Create your first ticket!";
    else if (filtered.length === 0) emptyState.innerText = query ? "No matching tickets found" : "No tickets match the selected priority filter.";
    filtered.forEach((t) => ticketList.appendChild(createTicketNode(t)));
}

loadData();
renderProjectList();
resetWorkspace();
