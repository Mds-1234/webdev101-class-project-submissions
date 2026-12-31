const STORAGE_KEY_PROJECTS = "task_manager_projects";
const STORAGE_KEY_NEXT_ID = "task_manager_next_ticket_id";

let allProjects = [];
let activeProject = null;
let ticketId = 1;
let editingTicketId = null;

// DOM elements
let projectList = document.querySelector(".projects");
let projectNameInput = document.querySelector(".project-name");
let projectError = document.querySelector(".project-error");
let createProjectBtn = document.querySelector(".create-project");

let activeProjectName = document.querySelector(".active-project-name");
let ticketList = document.querySelector(".tickets");
let ticketCount = document.querySelector(".ticket-count");
let completionSummary = document.querySelector(".completion-summary");
let emptyState = document.querySelector(".empty-state");

let renameProjectBtn = document.querySelector(".rename-project-btn");
let deleteProjectBtn = document.querySelector(".delete-project-btn");
let searchInput = document.querySelector(".search-tickets");
let priorityFilter = document.querySelector(".priority-filter");

let createTicketModalFlag = false;
let createTicketModal = document.querySelector(".create-ticket-modal");
let modalHeading = document.querySelector("#modal-heading");
let closeModalBtn = document.querySelector(".close-modal-btn");
let openModalBtn = document.querySelector(".open-modal-btn");
let ticketInfo = document.querySelector(".ticket-input-form");
let ticketError = document.querySelector(".ticket-error");
let createTicketBtn = document.querySelector(".create-ticket");

// Local Storage helpers
function saveToStorage() {
    localStorage.setItem(STORAGE_KEY_PROJECTS, JSON.stringify(allProjects));
    localStorage.setItem(STORAGE_KEY_NEXT_ID, String(ticketId));
}

function loadFromStorage() {
    try {
        const savedProjects = localStorage.getItem(STORAGE_KEY_PROJECTS);
        const savedNextId = localStorage.getItem(STORAGE_KEY_NEXT_ID);

        if (savedProjects) {
            const parsed = JSON.parse(savedProjects);
            if (Array.isArray(parsed)) {
                allProjects = parsed.map((proj) => ({
                    name: proj.name,
                    tickites: Array.isArray(proj.tickites)
                        ? proj.tickites.map((t) => ({
                            ...t,
                            status: t.status === "completed" ? "completed" : "pending"
                        }))
                        : []
                }));
            }
        }

        if (savedNextId) {
            const parsedId = Number(savedNextId);
            if (Number.isInteger(parsedId) && parsedId > 0) {
                ticketId = parsedId;
            }
        }
    } catch (err) {
        allProjects = [];
        ticketId = 1;
    }
}

// Project validation (Task 1 & Task 8)
function validateProjectName(rawName, excludedProject = null) {
    const trimmed = rawName.trim();
    if (trimmed === "") {
        return { valid: false, message: "Project name cannot be empty." };
    }
    if (trimmed.length < 3 || trimmed.length > 30) {
        return { valid: false, message: "Project name must be between 3 and 30 characters." };
    }

    const isDuplicate = allProjects.some(
        (proj) => proj !== excludedProject && proj.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (isDuplicate) {
        return { valid: false, message: "A project with this name already exists." };
    }

    return { valid: true, value: trimmed };
}

// Ticket validation (Task 2 & Task 3)
function validateTicketInput(title, description, priority) {
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const validPriorities = ["high", "medium", "low"];

    if (trimmedTitle === "") {
        return { valid: false, message: "Title cannot be empty." };
    }
    if (trimmedTitle.length < 3 || trimmedTitle.length > 60) {
        return { valid: false, message: "Title must be between 3 and 60 characters." };
    }
    if (trimmedDescription === "") {
        return { valid: false, message: "Description cannot be empty." };
    }
    if (trimmedDescription.length < 5 || trimmedDescription.length > 300) {
        return { valid: false, message: "Description must be between 5 and 300 characters." };
    }
    if (!validPriorities.includes(String(priority).toLowerCase())) {
        return { valid: false, message: "Priority must be High, Medium, or Low." };
    }

    return {
        valid: true,
        title: trimmedTitle,
        description: trimmedDescription,
        priority: String(priority).toLowerCase()
    };
}

// Create project object
function createProject(name) {
    let newProject = {
        name,
        tickites: []
    };

    allProjects.push(newProject);
    saveToStorage();
    return newProject;
}

// Create a project node
function createProjectNode(project) {
    let projectNode = document.createElement("li");
    let projectButton = document.createElement("button");
    projectButton.type = "button";
    projectButton.innerText = project.name;
    projectButton.setAttribute("aria-pressed", project === activeProject ? "true" : "false");

    if (project === activeProject) {
        projectNode.classList.add("active-project");
    }

    projectNode.appendChild(projectButton);
    projectNode.addEventListener("click", () => {
        selectProject(project, projectNode);
    });

    return projectNode;
}

// Render all projects in sidebar (ensures no duplicates)
function renderAllProjects() {
    projectList.innerHTML = "";
    allProjects.forEach((project) => {
        const node = createProjectNode(project);
        projectList.appendChild(node);
    });
}

createProjectBtn.addEventListener("click", () => {
    const result = validateProjectName(projectNameInput.value);
    if (!result.valid) {
        projectError.innerText = result.message;
        projectError.hidden = false;
        return;
    }

    projectError.innerText = "";
    projectError.hidden = true;

    createProject(result.value);
    renderAllProjects();
    projectNameInput.value = "";
});

// Select the active project
function selectProject(project, projectNode) {
    activeProject = project;
    activeProjectName.innerText = activeProject.name;

    openModalBtn.disabled = false;
    renameProjectBtn.disabled = false;
    deleteProjectBtn.disabled = false;
    searchInput.disabled = false;
    priorityFilter.disabled = false;

    // Reset search and filter when switching projects
    searchInput.value = "";
    priorityFilter.value = "all";

    let allProjectNodes = document.querySelectorAll(".projects li");
    allProjectNodes.forEach((node) => {
        node.classList.remove("active-project");
        node.querySelector("button").setAttribute("aria-pressed", "false");
    });

    if (projectNode) {
        projectNode.classList.add("active-project");
        projectNode.querySelector("button").setAttribute("aria-pressed", "true");
    }

    renderTickets();
}

function resetWorkspace() {
    activeProject = null;
    activeProjectName.innerText = "Select a project";
    ticketCount.innerText = "No active project";
    completionSummary.innerText = "";
    completionSummary.hidden = true;

    openModalBtn.disabled = true;
    renameProjectBtn.disabled = true;
    deleteProjectBtn.disabled = true;

    searchInput.value = "";
    searchInput.disabled = true;
    priorityFilter.value = "all";
    priorityFilter.disabled = true;

    ticketList.innerHTML = "";
    emptyState.innerText = "Create or select a project to view its tickets.";
    emptyState.hidden = false;
}

// Rename active project (Task 8)
renameProjectBtn.addEventListener("click", () => {
    if (activeProject === null) return;

    const newNameInput = prompt("Enter new project name:", activeProject.name);
    if (newNameInput === null) return; // Cancelled

    const result = validateProjectName(newNameInput, activeProject);
    if (!result.valid) {
        alert(result.message);
        return;
    }

    activeProject.name = result.value;
    activeProjectName.innerText = activeProject.name;
    saveToStorage();
    renderAllProjects();
});

// Delete active project (Task 9)
deleteProjectBtn.addEventListener("click", () => {
    if (activeProject === null) return;

    const confirmed = confirm(
        `Are you sure you want to delete "${activeProject.name}"? All tickets inside this project will also be deleted.`
    );
    if (!confirmed) return;

    allProjects = allProjects.filter((proj) => proj !== activeProject);
    saveToStorage();
    renderAllProjects();
    resetWorkspace();
});

// Open and close modal
function openModal(ticketToEdit = null) {
    if (activeProject === null) return;

    ticketError.innerText = "";
    ticketError.hidden = true;

    if (ticketToEdit) {
        editingTicketId = ticketToEdit.id;
        modalHeading.innerText = "Edit ticket";
        createTicketBtn.innerText = "Save changes";
        ticketInfo.querySelector("[name='title']").value = ticketToEdit.title;
        ticketInfo.querySelector("[name='description']").value = ticketToEdit.description;
        const radio = ticketInfo.querySelector(`[name='priority'][value='${ticketToEdit.priority}']`);
        if (radio) radio.checked = true;
    } else {
        editingTicketId = null;
        modalHeading.innerText = "Create ticket";
        createTicketBtn.innerText = "Create ticket";
        ticketInfo.reset();
    }

    createTicketModal.classList.remove("close-modal");
    createTicketModalFlag = true;
    ticketInfo.querySelector("[name='title']").focus();
}

function closeModal() {
    createTicketModal.classList.add("close-modal");
    createTicketModalFlag = false;
    editingTicketId = null;
    modalHeading.innerText = "Create ticket";
    createTicketBtn.innerText = "Create ticket";
    ticketError.innerText = "";
    ticketError.hidden = true;
    ticketInfo.reset();
    openModalBtn.focus();
}

openModalBtn.addEventListener("click", () => {
    openModal();
});

closeModalBtn.addEventListener("click", () => {
    closeModal();
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && createTicketModalFlag) {
        closeModal();
    }
});

// Create ticket inside active project
function createTicket(ticketData) {
    if (activeProject === null) return;

    let newTicket = {
        id: ticketId,
        title: ticketData.title,
        description: ticketData.description,
        priority: ticketData.priority,
        status: "pending"
    };

    ticketId++;
    activeProject.tickites.push(newTicket);
    saveToStorage();
}

ticketInfo.addEventListener("submit", (e) => {
    e.preventDefault();
    if (activeProject === null) {
        ticketError.innerText = "Please select a project first.";
        ticketError.hidden = false;
        return;
    }

    const formData = new FormData(ticketInfo);
    const rawData = Object.fromEntries(formData);
    const validation = validateTicketInput(
        rawData.title || "",
        rawData.description || "",
        rawData.priority || ""
    );

    if (!validation.valid) {
        ticketError.innerText = validation.message;
        ticketError.hidden = false;
        return;
    }

    if (editingTicketId !== null) {
        const ticket = activeProject.tickites.find((t) => t.id === editingTicketId);
        if (ticket) {
            ticket.title = validation.title;
            ticket.description = validation.description;
            ticket.priority = validation.priority;
            saveToStorage();
        }
    } else {
        createTicket(validation);
    }

    renderTickets();
    closeModal();
});

// Create a ticket node
function createTicketNode(ticket) {
    const status = ticket.status === "completed" ? "completed" : "pending";
    let ticketNode = document.createElement("div");
    ticketNode.classList.add("ticket-card", "priority-" + ticket.priority);
    if (status === "completed") {
        ticketNode.classList.add("completed");
    }

    ticketNode.innerHTML = `
        <div class="ticket-header">
            <span class="ticket-id"></span>
            <div class="ticket-badges">
                <span class="ticket-status"></span>
                <span class="ticket-priority"></span>
            </div>
        </div>
        <h3 class="ticket-title"></h3>
        <p class="ticket-description"></p>
        <div class="ticket-actions">
            <label class="status-toggle-label">
                <input type="checkbox" class="status-checkbox" />
                <span>Completed</span>
            </label>
            <button class="edit-ticket-btn secondary-btn" type="button">Edit</button>
            <button class="delete-ticket-btn" type="button">Delete</button>
        </div>
    `;

    ticketNode.querySelector(".ticket-id").innerText = "Ticket #" + ticket.id;
    ticketNode.querySelector(".ticket-title").innerText = ticket.title;
    ticketNode.querySelector(".ticket-description").innerText = ticket.description;
    ticketNode.querySelector(".ticket-priority").innerText = ticket.priority;
    ticketNode.querySelector(".ticket-status").innerText = status === "completed" ? "Completed" : "Pending";

    const statusCheckbox = ticketNode.querySelector(".status-checkbox");
    statusCheckbox.checked = status === "completed";
    statusCheckbox.addEventListener("change", () => {
        toggleTicketStatus(ticket.id);
    });

    let editTicketBtn = ticketNode.querySelector(".edit-ticket-btn");
    let deleteTicketBtn = ticketNode.querySelector(".delete-ticket-btn");

    editTicketBtn.addEventListener("click", () => {
        editTicket(ticket.id);
    });

    deleteTicketBtn.addEventListener("click", () => {
        deleteTicket(ticket.id);
    });

    return ticketNode;
}

// Render tickets of the active project with search, filter, and completion summary
function renderTickets() {
    ticketList.innerHTML = "";
    if (activeProject === null) return;

    const allTickets = activeProject.tickites;
    const totalCount = allTickets.length;
    const completedCount = allTickets.filter((t) => t.status === "completed").length;

    completionSummary.innerText = `${completedCount} of ${totalCount} tickets completed`;
    completionSummary.hidden = false;

    const query = searchInput.value.trim().toLowerCase();
    const selectedPriority = priorityFilter.value;

    const filteredTickets = allTickets.filter((ticket) => {
        const matchesSearch =
            query === "" ||
            ticket.title.toLowerCase().includes(query) ||
            ticket.description.toLowerCase().includes(query);

        const matchesPriority =
            selectedPriority === "all" || ticket.priority === selectedPriority;

        return matchesSearch && matchesPriority;
    });

    if (totalCount === 0) {
        ticketCount.innerText = "0 tickets";
        emptyState.innerText = "No tickets in this project. Create your first ticket!";
        emptyState.hidden = false;
    } else {
        ticketCount.innerText = `Showing ${filteredTickets.length} of ${totalCount} tickets`;
        if (filteredTickets.length === 0) {
            emptyState.innerText = query !== ""
                ? "No matching tickets found"
                : "No tickets match the selected priority filter.";
            emptyState.hidden = false;
        } else {
            emptyState.hidden = true;
        }
    }

    filteredTickets.forEach((ticket) => {
        let ticketNode = createTicketNode(ticket);
        ticketList.appendChild(ticketNode);
    });
}

function toggleTicketStatus(id) {
    if (activeProject === null) return;
    const ticket = activeProject.tickites.find((t) => t.id === id);
    if (!ticket) return;

    ticket.status = ticket.status === "completed" ? "pending" : "completed";
    saveToStorage();
    renderTickets();
}

function editTicket(id) {
    if (activeProject === null) return;
    const ticket = activeProject.tickites.find((t) => t.id === id);
    if (!ticket) return;

    openModal(ticket);
}

function deleteTicket(id) {
    if (activeProject === null) return;
    const confirmed = confirm("Are you sure you want to delete this ticket?");
    if (!confirmed) return;

    activeProject.tickites = activeProject.tickites.filter((t) => t.id !== id);
    saveToStorage();
    renderTickets();
}

// Search and filter listeners
searchInput.addEventListener("input", renderTickets);
priorityFilter.addEventListener("change", renderTickets);

// Initialize app on load
loadFromStorage();
renderAllProjects();
resetWorkspace();
