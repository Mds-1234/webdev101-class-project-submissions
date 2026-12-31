
// ==========================================
// TASK MANAGEMENT APP
// Complete DOM Assignment - Stages 1 to 10
// ==========================================

const STORAGE_KEY = "taskManagementAppData";

// Application data
let allProjects = [];
let activeProject = null;
let nextTicketId = 1;
let editingTicketId = null;

// DOM elements
const projectList = document.querySelector(".projects");
const projectNameInput = document.querySelector(".project-name");
const createProjectBtn = document.querySelector(".create-project");
const activeProjectName = document.querySelector(".active-project-name");
const ticketList = document.querySelector(".tickets");
const ticketCount = document.querySelector(".ticket-count");
const emptyState = document.querySelector(".empty-state");

const createTicketModal = document.querySelector(".create-ticket-modal");
const closeModalBtn = document.querySelector(".close-modal-btn");
const openModalBtn = document.querySelector(".open-modal-btn");
const ticketInfo = document.querySelector(".ticket-input-form");

const titleInput = ticketInfo.querySelector("[name='title']");
const descriptionInput = ticketInfo.querySelector("[name='description']");
const priorityInputs = ticketInfo.querySelectorAll("[name='priority']");

const modalHeading = document.querySelector("#modal-heading");
const submitTicketBtn = ticketInfo.querySelector(".create-ticket");

let modalOpen = false;

// ==========================================
// CREATE EXTRA UI CONTROLS
// ==========================================

// Project validation message
const projectError = document.createElement("p");
projectError.className = "project-error";
projectError.setAttribute("aria-live", "polite");
projectNameInput.insertAdjacentElement("afterend", projectError);

// Search and priority filter
const ticketControls = document.createElement("div");
ticketControls.className = "ticket-controls";

ticketControls.innerHTML = `
    <input
        type="text"
        class="search-tickets"
        placeholder="Search tickets..."
        aria-label="Search tickets"
    >

    <select class="priority-filter" aria-label="Filter by priority">
        <option value="all">All priorities</option>
        <option value="high">High</option>
        <option value="medium">Medium</option>
        <option value="low">Low</option>
    </select>
`;

const searchInput = ticketControls.querySelector(".search-tickets");
const priorityFilter = ticketControls.querySelector(".priority-filter");

document.querySelector(".panel h2").insertAdjacentElement(
    "afterend",
    ticketControls
);

// Project actions
const projectActions = document.createElement("div");
projectActions.className = "project-actions";

projectActions.innerHTML = `
    <button class="rename-project-btn secondary-btn" type="button">
        Rename Project
    </button>

    <button class="delete-project-btn" type="button">
        Delete Project
    </button>
`;

openModalBtn.insertAdjacentElement("afterend", projectActions);

const renameProjectBtn = projectActions.querySelector(".rename-project-btn");
const deleteProjectBtn = projectActions.querySelector(".delete-project-btn");

// Completion summary
const completionSummary = document.createElement("p");
completionSummary.className = "completion-summary";
ticketCount.insertAdjacentElement("afterend", completionSummary);

// Ticket validation messages
function createErrorElement(element) {
    const error = document.createElement("p");
    error.className = "ticket-error";
    error.setAttribute("aria-live", "polite");

    element.insertAdjacentElement("afterend", error);
    return error;
}

const titleError = createErrorElement(titleInput);
const descriptionError = createErrorElement(descriptionInput);

const priorityFieldset = ticketInfo.querySelector("fieldset");
const priorityError = createErrorElement(priorityFieldset);

// Disable browser validation so custom messages are displayed
titleInput.required = false;
descriptionInput.required = false;

// ==========================================
// LOCAL STORAGE
// ==========================================

function saveData() {
    const data = {
        projects: allProjects,
        nextTicketId: nextTicketId
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function loadData() {
    try {
        const savedData = localStorage.getItem(STORAGE_KEY);

        if (!savedData) return;

        const data = JSON.parse(savedData);

        if (!data || !Array.isArray(data.projects)) return;

        allProjects = data.projects.map(project => ({
            name: String(project.name || ""),
            tickets: Array.isArray(project.tickets)
                ? project.tickets.map(ticket => ({
                    id: Number(ticket.id),
                    title: String(ticket.title || ""),
                    description: String(ticket.description || ""),
                    priority: ["high", "medium", "low"].includes(ticket.priority)
                        ? ticket.priority
                        : "medium",
                    status: ticket.status === "completed"
                        ? "completed"
                        : "pending"
                }))
                : []
        }));

        const maximumId = allProjects.reduce((max, project) => {
            return project.tickets.reduce(
                (ticketMax, ticket) => Math.max(ticketMax, ticket.id || 0),
                max
            );
        }, 0);

        nextTicketId = Math.max(
            Number(data.nextTicketId) || 1,
            maximumId + 1
        );

    } catch (error) {
        console.error("Unable to restore saved data:", error);
        allProjects = [];
        nextTicketId = 1;
    }
}

// ==========================================
// PROJECT VALIDATION
// ==========================================

function validateInput(input, excludedProject = null) {
    const name = input.trim();

    if (!name) {
        return "Project name cannot be empty.";
    }

    if (name.length < 3) {
        return "Project name must contain at least 3 characters.";
    }

    if (name.length > 30) {
        return "Project name cannot exceed 30 characters.";
    }

    const duplicate = allProjects.some(project =>
        project !== excludedProject &&
        project.name.toLowerCase() === name.toLowerCase()
    );

    if (duplicate) {
        return "A project with this name already exists.";
    }

    return "";
}

// ==========================================
// PROJECT FUNCTIONS
// ==========================================

function createProject(name) {
    const project = {
        name: name,
        tickets: []
    };

    allProjects.push(project);

    saveData();
    renderProjects();
    selectProject(project);

    return project;
}

function createProjectNode(project) {
    const projectNode = document.createElement("li");
    const button = document.createElement("button");

    button.type = "button";
    button.innerText = project.name;
    button.setAttribute("aria-pressed", "false");

    button.addEventListener("click", () => {
        selectProject(project);
    });

    projectNode.appendChild(button);

    return projectNode;
}

function renderProjects() {
    projectList.innerHTML = "";

    allProjects.forEach(project => {
        const node = createProjectNode(project);

        if (project === activeProject) {
            node.classList.add("active-project");
            node.querySelector("button").setAttribute("aria-pressed", "true");
        }

        projectList.appendChild(node);
    });
}

function selectProject(project) {
    activeProject = project;

    // Reset filters when changing projects
    searchInput.value = "";
    priorityFilter.value = "all";

    const hasProject = activeProject !== null;

    openModalBtn.disabled = !hasProject;
    renameProjectBtn.disabled = !hasProject;
    deleteProjectBtn.disabled = !hasProject;
    searchInput.disabled = !hasProject;
    priorityFilter.disabled = !hasProject;

    if (hasProject) {
        activeProjectName.innerText = project.name;
    } else {
        activeProjectName.innerText = "Select a project";
    }

    renderProjects();
    renderTickets();
}

// Create project
createProjectBtn.addEventListener("click", () => {
    const name = projectNameInput.value.trim();
    const error = validateInput(name);

    if (error) {
        projectError.innerText = error;
        return;
    }

    projectError.innerText = "";

    createProject(name);

    projectNameInput.value = "";
});

// ==========================================
// TICKET VALIDATION
// ==========================================

function validateTicketInput(data) {
    const errors = {};

    const title = data.title.trim();
    const description = data.description.trim();

    if (title.length < 3) {
        errors.title = "Title must contain at least 3 characters.";
    } else if (title.length > 60) {
        errors.title = "Title cannot exceed 60 characters.";
    }

    if (description.length < 5) {
        errors.description = "Description must contain at least 5 characters.";
    } else if (description.length > 300) {
        errors.description = "Description cannot exceed 300 characters.";
    }

    if (!["high", "medium", "low"].includes(data.priority)) {
        errors.priority = "Please select a valid priority.";
    }

    return errors;
}

function clearTicketErrors() {
    titleError.innerText = "";
    descriptionError.innerText = "";
    priorityError.innerText = "";
}

// ==========================================
// TICKET MODAL
// ==========================================

function resetModalMode() {
    editingTicketId = null;

    modalHeading.innerText = "Create ticket";
    submitTicketBtn.innerText = "Create ticket";

    clearTicketErrors();
}

function openModal(ticket = null) {
    if (!activeProject) return;

    ticketInfo.reset();
    resetModalMode();

    if (ticket) {
        editingTicketId = ticket.id;

        modalHeading.innerText = "Edit ticket";
        submitTicketBtn.innerText = "Save changes";

        titleInput.value = ticket.title;
        descriptionInput.value = ticket.description;

        const selectedPriority = ticketInfo.querySelector(
            `[name="priority"][value="${ticket.priority}"]`
        );

        if (selectedPriority) {
            selectedPriority.checked = true;
        }
    }

    createTicketModal.classList.remove("close-modal");
    modalOpen = true;

    titleInput.focus();
}

function closeModal() {
    createTicketModal.classList.add("close-modal");

    modalOpen = false;
    ticketInfo.reset();

    resetModalMode();

    openModalBtn.focus();
}

openModalBtn.addEventListener("click", () => {
    openModal();
});

closeModalBtn.addEventListener("click", closeModal);

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && modalOpen) {
        closeModal();
    }
});

// ==========================================
// CREATE AND UPDATE TICKETS
// ==========================================

function createTicket(ticketData) {
    if (!activeProject) return;

    const newTicket = {
        id: nextTicketId++,
        title: ticketData.title,
        description: ticketData.description,
        priority: ticketData.priority,
        status: "pending"
    };

    activeProject.tickets.push(newTicket);

    saveData();
}

function updateTicket(id, ticketData) {
    const ticket = activeProject.tickets.find(
        ticket => ticket.id === id
    );

    if (!ticket) return;

    ticket.title = ticketData.title;
    ticket.description = ticketData.description;
    ticket.priority = ticketData.priority;

    // Preserve the existing completion status
    saveData();
}

// Ticket form submission
ticketInfo.addEventListener("submit", event => {
    event.preventDefault();

    if (!activeProject) return;

    const formData = new FormData(ticketInfo);
    const data = Object.fromEntries(formData);

    const errors = validateTicketInput(data);

    titleError.innerText = errors.title || "";
    descriptionError.innerText = errors.description || "";
    priorityError.innerText = errors.priority || "";

    if (Object.keys(errors).length > 0) {
        return;
    }

    data.title = data.title.trim();
    data.description = data.description.trim();

    if (editingTicketId !== null) {
        updateTicket(editingTicketId, data);
    } else {
        createTicket(data);
    }

    renderTickets();
    closeModal();
});

// ==========================================
// EDIT TICKET
// ==========================================

function editTicket(id) {
    const ticket = activeProject.tickets.find(
        ticket => ticket.id === id
    );

    if (!ticket) return;

    openModal(ticket);
}

// ==========================================
// DELETE TICKET
// ==========================================

function deleteTicket(id) {
    if (!activeProject) return;

    const confirmed = confirm(
        "Are you sure you want to delete this ticket?"
    );

    if (!confirmed) return;

    activeProject.tickets = activeProject.tickets.filter(
        ticket => ticket.id !== id
    );

    saveData();
    renderTickets();
}

// ==========================================
// COMPLETED / PENDING STATUS
// ==========================================

function toggleTicketStatus(id) {
    if (!activeProject) return;

    const ticket = activeProject.tickets.find(
        ticket => ticket.id === id
    );

    if (!ticket) return;

    ticket.status = ticket.status === "completed"
        ? "pending"
        : "completed";

    saveData();
    renderTickets();
}

// ==========================================
// CREATE TICKET CARD
// ==========================================

function createTicketNode(ticket) {
    const ticketNode = document.createElement("div");

    ticketNode.classList.add(
        "ticket-card",
        "priority-" + ticket.priority
    );

    if (ticket.status === "completed") {
        ticketNode.classList.add("completed-ticket");
    }

    ticketNode.innerHTML = `
        <div class="ticket-header">
            <span class="ticket-id"></span>
            <span class="ticket-priority"></span>
        </div>

        <h3 class="ticket-title"></h3>

        <p class="ticket-description"></p>

        <label class="ticket-status-control">
            <input type="checkbox" class="status-checkbox">
            <span class="status-text"></span>
        </label>

        <div class="ticket-actions">
            <button class="edit-ticket-btn secondary-btn" type="button">
                Edit
            </button>

            <button class="delete-ticket-btn" type="button">
                Delete
            </button>
        </div>
    `;

    ticketNode.querySelector(".ticket-id").innerText =
        "Ticket #" + ticket.id;

    ticketNode.querySelector(".ticket-title").innerText =
        ticket.title;

    ticketNode.querySelector(".ticket-description").innerText =
        ticket.description;

    ticketNode.querySelector(".ticket-priority").innerText =
        ticket.priority;

    const statusCheckbox = ticketNode.querySelector(".status-checkbox");
    const statusText = ticketNode.querySelector(".status-text");

    statusCheckbox.checked = ticket.status === "completed";

    statusText.innerText = ticket.status === "completed"
        ? "Completed"
        : "Pending";

    statusCheckbox.addEventListener("change", () => {
        toggleTicketStatus(ticket.id);
    });

    ticketNode.querySelector(".edit-ticket-btn").addEventListener(
        "click",
        () => editTicket(ticket.id)
    );

    ticketNode.querySelector(".delete-ticket-btn").addEventListener(
        "click",
        () => deleteTicket(ticket.id)
    );

    return ticketNode;
}

// ==========================================
// SEARCH AND PRIORITY FILTER
// ==========================================

searchInput.addEventListener("input", renderTickets);

priorityFilter.addEventListener("change", renderTickets);

// ==========================================
// RENDER TICKETS
// ==========================================

function renderTickets() {
    ticketList.innerHTML = "";

    if (!activeProject) {
        ticketCount.innerText = "No active project";
        completionSummary.innerText = "";
        emptyState.innerText =
            "Create or select a project to view its tickets.";

        emptyState.hidden = false;
        return;
    }

    const allTickets = activeProject.tickets;

    const query = searchInput.value.trim().toLowerCase();
    const selectedPriority = priorityFilter.value;

    const visibleTickets = allTickets.filter(ticket => {
        const matchesSearch =
            ticket.title.toLowerCase().includes(query) ||
            ticket.description.toLowerCase().includes(query);

        const matchesPriority =
            selectedPriority === "all" ||
            ticket.priority === selectedPriority;

        return matchesSearch && matchesPriority;
    });

    ticketCount.innerText =
        `Showing ${visibleTickets.length} of ${allTickets.length} tickets`;

    const completedCount = allTickets.filter(
        ticket => ticket.status === "completed"
    ).length;

    completionSummary.innerText =
        `${completedCount} of ${allTickets.length} tickets completed`;

    if (visibleTickets.length === 0) {
        emptyState.hidden = false;

        if (allTickets.length === 0) {
            emptyState.innerText =
                "No tickets in this project. Create your first ticket!";
        } else {
            emptyState.innerText = "No matching tickets found.";
        }

        return;
    }

    emptyState.hidden = true;

    visibleTickets.forEach(ticket => {
        ticketList.appendChild(createTicketNode(ticket));
    });
}

// ==========================================
// RENAME PROJECT
// ==========================================

renameProjectBtn.addEventListener("click", () => {
    if (!activeProject) return;

    const newName = prompt(
        "Enter the new project name:",
        activeProject.name
    );

    if (newName === null) return;

    const trimmedName = newName.trim();

    const error = validateInput(trimmedName, activeProject);

    if (error) {
        alert(error);
        return;
    }

    activeProject.name = trimmedName;

    saveData();
    renderProjects();

    activeProjectName.innerText = activeProject.name;
});

// ==========================================
// DELETE PROJECT
// ==========================================

deleteProjectBtn.addEventListener("click", () => {
    if (!activeProject) return;

    const confirmed = confirm(
        `Are you sure you want to delete "${activeProject.name}"? ` +
        "All tickets inside this project will also be deleted."
    );

    if (!confirmed) return;

    allProjects = allProjects.filter(
        project => project !== activeProject
    );

    activeProject = null;

    searchInput.value = "";
    priorityFilter.value = "all";

    saveData();

    renderProjects();
    selectProject(null);
});

// ==========================================
// INITIALIZE APPLICATION
// ==========================================

function initializeApp() {
    loadData();

    renderProjects();

    selectProject(null);
}

initializeApp();
