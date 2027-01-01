// ============================================================================
// 1. APPLICATION STATE & CONSTANTS
// ============================================================================

const STORAGE_KEY = "taskManagerAppState";
const VALID_PRIORITIES = ["high", "medium", "low"];

// Core state (retaining starter variable names and project.tickites structure)
let allProjects = [];
let activeProject = null;
let ticketId = 1; // Monotonically increasing counter so deleted IDs are never reused

// Modal state: null means "Create mode", a number means "Edit mode" for that ticket ID
let createTicketModalFlag = false;
let editingTicketId = null;

// ============================================================================
// 2. DOM ELEMENT REFERENCES
// ============================================================================

// Sidebar: project list and creation form
const projectList = document.querySelector(".projects");
const projectNameInput = document.querySelector(".project-name");
const projectError = document.querySelector(".project-error");
const createProjectBtn = document.querySelector(".create-project");

// Workspace topbar: project heading, stats, rename form, and project buttons
const activeProjectName = document.querySelector(".active-project-name");
const ticketCount = document.querySelector(".ticket-count");
const completionSummary = document.querySelector(".completion-summary");
const renameProjectBtn = document.querySelector(".rename-project-btn");
const deleteProjectBtn = document.querySelector(".delete-project-btn");
const openModalBtn = document.querySelector(".open-modal-btn");

const renameProjectForm = document.querySelector(".rename-project-form");
const renameProjectInput = document.querySelector(".rename-project-input");
const renameError = document.querySelector(".rename-error");
const cancelRenameBtn = document.querySelector(".cancel-rename-btn");

// Workspace ticket panel: search, priority filter, empty state, and ticket grid
const searchInput = document.querySelector(".search-tickets");
const priorityFilter = document.querySelector(".priority-filter");
const emptyState = document.querySelector(".empty-state");
const ticketList = document.querySelector(".tickets");

// Ticket modal: create / edit form and field-level error elements
const createTicketModal = document.querySelector(".create-ticket-modal");
const modalHeading = document.querySelector("#modal-heading");
const closeModalBtn = document.querySelector(".close-modal-btn");
const ticketInfo = document.querySelector(".ticket-input-form");
const titleInput = ticketInfo.querySelector("#title");
const descriptionInput = ticketInfo.querySelector("#description");
const createTicketBtn = document.querySelector(".create-ticket");

const modalGeneralError = document.querySelector("#modal-general-error");
const titleError = document.querySelector("#title-error");
const descriptionError = document.querySelector("#description-error");
const priorityError = document.querySelector("#priority-error");

// ============================================================================
// 3. LOCAL STORAGE PERSISTENCE (Task 10)
// ============================================================================

// Save all projects and the next ticket ID counter to Local Storage
function saveToStorage() {
    try {
        const dataToSave = {
            projects: allProjects,
            nextTicketId: ticketId
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
    } catch (error) {
        console.error("Failed to save data to Local Storage:", error);
    }
}

// Restore saved projects and nextTicketId when the page loads
function loadFromStorage() {
    try {
        const rawData = localStorage.getItem(STORAGE_KEY);
        if (!rawData) return;

        const parsedData = JSON.parse(rawData);
        if (!parsedData || !Array.isArray(parsedData.projects)) return;

        let maxExistingId = 0;

        // Normalize restored projects and tickets (treating missing status as "pending")
        allProjects = parsedData.projects
            .filter((proj) => proj && typeof proj.name === "string")
            .map((proj) => {
                const rawTickets = Array.isArray(proj.tickites) ? proj.tickites : [];
                const normalizedTickets = rawTickets.map((ticket) => {
                    const numericId = Number(ticket.id) || 1;
                    if (numericId > maxExistingId) {
                        maxExistingId = numericId;
                    }
                    return {
                        id: numericId,
                        title: String(ticket.title || ""),
                        description: String(ticket.description || ""),
                        priority: VALID_PRIORITIES.includes(String(ticket.priority).toLowerCase())
                            ? String(ticket.priority).toLowerCase()
                            : "medium",
                        status: ticket.status === "completed" ? "completed" : "pending"
                    };
                });

                return {
                    name: proj.name,
                    tickites: normalizedTickets
                };
            });

        // Persist next ticket ID so deleted ticket IDs are never reused
        const storedNextId = Number(parsedData.nextTicketId) || 1;
        ticketId = Math.max(storedNextId, maxExistingId + 1);
    } catch (error) {
        console.error("Failed to load data from Local Storage:", error);
        allProjects = [];
        ticketId = 1;
    }
}

// ============================================================================
// 4. VALIDATION & ERROR DISPLAY HELPERS (Tasks 1, 2, 8)
// ============================================================================

// Show or clear an error message element and toggle aria-invalid on its input
function setFieldError(errorElement, inputElement, message) {
    if (message) {
        errorElement.innerText = message;
        errorElement.hidden = false;
        if (inputElement) {
            inputElement.setAttribute("aria-invalid", "true");
        }
    } else {
        errorElement.innerText = "";
        errorElement.hidden = true;
        if (inputElement) {
            inputElement.removeAttribute("aria-invalid");
        }
    }
}

// Validate a project name (used for both Create Project and Rename Project)
// Returns an error string if invalid, or "" (empty string) if valid.
function validateInput(rawName, excludeProject = null) {
    const trimmedName = String(rawName || "").trim();

    if (trimmedName.length === 0) {
        return "Project name cannot be empty.";
    }

    if (trimmedName.length < 3 || trimmedName.length > 30) {
        return "Project name must be between 3 and 30 characters.";
    }

    const isDuplicate = allProjects.some(
        (project) =>
            project !== excludeProject &&
            project.name.toLowerCase() === trimmedName.toLowerCase()
    );

    if (isDuplicate) {
        return "A project with this name already exists.";
    }

    return "";
}

// Validate ticket modal inputs (used for both Create Ticket and Edit Ticket)
function validateTicketForm(rawTitle, rawDescription, rawPriority) {
    const trimmedTitle = String(rawTitle || "").trim();
    const trimmedDescription = String(rawDescription || "").trim();
    const normalizedPriority = String(rawPriority || "").trim().toLowerCase();

    const errors = {
        general: "",
        title: "",
        description: "",
        priority: ""
    };

    if (activeProject === null) {
        errors.general = "Please select a project before creating a ticket.";
    }

    if (trimmedTitle.length === 0) {
        errors.title = "Title is required and cannot be only spaces.";
    } else if (trimmedTitle.length < 3 || trimmedTitle.length > 60) {
        errors.title = "Title must be between 3 and 60 characters.";
    }

    if (trimmedDescription.length === 0) {
        errors.description = "Description is required and cannot be only spaces.";
    } else if (trimmedDescription.length < 5 || trimmedDescription.length > 300) {
        errors.description = "Description must be between 5 and 300 characters.";
    }

    if (!VALID_PRIORITIES.includes(normalizedPriority)) {
        errors.priority = "Priority must be High, Medium, or Low.";
    }

    const isValid =
        !errors.general && !errors.title && !errors.description && !errors.priority;

    return {
        isValid,
        errors,
        cleanedData: {
            title: trimmedTitle,
            description: trimmedDescription,
            priority: normalizedPriority
        }
    };
}

function clearModalErrors() {
    setFieldError(modalGeneralError, null, "");
    setFieldError(titleError, titleInput, "");
    setFieldError(descriptionError, descriptionInput, "");
    setFieldError(priorityError, null, "");
}

// ============================================================================
// 5. PROJECT MANAGEMENT — CREATE, SELECT, RENAME, DELETE (Tasks 1, 8, 9)
// ============================================================================

// Add a new project object to state
function createProject(name) {
    const newProject = {
        name,
        tickites: []
    };

    allProjects.push(newProject);
    return newProject;
}

// Build a single <li><button>...</button></li> sidebar item
function createProjectNode(name) {
    const projectNode = document.createElement("li");
    const projectButton = document.createElement("button");
    projectButton.type = "button";
    projectButton.innerText = name;
    projectButton.setAttribute("aria-pressed", "false");
    projectNode.appendChild(projectButton);
    return projectNode;
}

// Render a single newly created project node (retained from starter structure)
function renderProjects(name, project) {
    const projectNode = createProjectNode(name);
    projectList.appendChild(projectNode);

    projectNode.addEventListener("click", () => {
        selectProject(project, projectNode);
    });
}

// Re-render the entire sidebar project list cleanly without duplicates
function renderAllProjects() {
    projectList.innerHTML = "";
    allProjects.forEach((project) => {
        const projectNode = createProjectNode(project.name);
        if (project === activeProject) {
            projectNode.classList.add("active-project");
            projectNode.querySelector("button").setAttribute("aria-pressed", "true");
        }
        projectNode.addEventListener("click", () => {
            selectProject(project, projectNode);
        });
        projectList.appendChild(projectNode);
    });
}

// Handle creating a project with Task 1 validation
function handleCreateProject() {
    const rawName = projectNameInput.value;
    const errorMessage = validateInput(rawName);

    if (errorMessage) {
        setFieldError(projectError, projectNameInput, errorMessage);
        projectNameInput.focus();
        return;
    }

    const trimmedName = rawName.trim();
    const newProject = createProject(trimmedName);
    saveToStorage();

    renderProjects(trimmedName, newProject);
    projectNameInput.value = "";
    setFieldError(projectError, projectNameInput, "");
}

// Select an active project and enable workspace controls
function selectProject(project, projectNode) {
    const isSwitchingProject = activeProject !== project;
    activeProject = project;
    activeProjectName.innerText = activeProject.name;

    // Enable project-specific controls
    openModalBtn.disabled = false;
    renameProjectBtn.disabled = false;
    deleteProjectBtn.disabled = false;
    searchInput.disabled = false;
    priorityFilter.disabled = false;

    // Close inline rename box if open
    closeRenameForm();

    // Reset search and priority filter whenever switching projects (Tasks 5 & 6)
    if (isSwitchingProject) {
        searchInput.value = "";
        priorityFilter.value = "all";
    }

    // Highlight active project in sidebar
    const allProjectNodes = document.querySelectorAll(".projects li");
    allProjectNodes.forEach((node) => {
        node.classList.remove("active-project");
        node.querySelector("button").setAttribute("aria-pressed", "false");
    });

    if (projectNode) {
        projectNode.classList.add("active-project");
        projectNode.querySelector("button").setAttribute("aria-pressed", "true");
    } else {
        renderAllProjects();
    }

    renderTickets();
}

// Reset main workspace to initial unselected state (used on startup & project delete)
function resetWorkspace() {
    activeProject = null;
    activeProjectName.innerText = "Select a project";
    ticketCount.innerText = "No active project";

    completionSummary.innerText = "";
    completionSummary.hidden = true;

    searchInput.value = "";
    searchInput.disabled = true;

    priorityFilter.value = "all";
    priorityFilter.disabled = true;

    openModalBtn.disabled = true;
    renameProjectBtn.disabled = true;
    deleteProjectBtn.disabled = true;

    closeRenameForm();
    if (createTicketModalFlag) {
        closeModal();
    }

    ticketList.innerHTML = "";
    emptyState.innerText = "Create or select a project to view its tickets.";
    emptyState.hidden = false;
}

// Open inline form to rename the active project (Task 8)
function openRenameForm() {
    if (activeProject === null) return;
    renameProjectForm.hidden = false;
    renameProjectInput.value = activeProject.name;
    setFieldError(renameError, renameProjectInput, "");
    renameProjectInput.focus();
    renameProjectInput.select();
}

// Close inline rename form without modifying the project
function closeRenameForm() {
    renameProjectForm.hidden = true;
    renameProjectInput.value = "";
    setFieldError(renameError, renameProjectInput, "");
}

// Validate and apply new project name (Task 8)
function handleRenameProject(e) {
    e.preventDefault();
    if (activeProject === null) return;

    const rawNewName = renameProjectInput.value;
    // Exclude activeProject from duplicate check so keeping/recasing own name is allowed
    const errorMessage = validateInput(rawNewName, activeProject);

    if (errorMessage) {
        setFieldError(renameError, renameProjectInput, errorMessage);
        renameProjectInput.focus();
        return;
    }

    activeProject.name = rawNewName.trim();
    activeProjectName.innerText = activeProject.name;
    closeRenameForm();
    renderAllProjects();
    saveToStorage();
    renameProjectBtn.focus();
}

// Confirm and delete the active project along with all its tickets (Task 9)
function handleDeleteProject() {
    if (activeProject === null) return;

    const confirmed = window.confirm(
        `Are you sure you want to delete project "${activeProject.name}"? All tickets inside this project will also be permanently deleted.`
    );
    if (!confirmed) return;

    allProjects = allProjects.filter((project) => project !== activeProject);
    saveToStorage();
    resetWorkspace();
    renderAllProjects();
}

// ============================================================================
// 6. MODAL MANAGEMENT — CREATE & EDIT MODE (Tasks 2, 3)
// ============================================================================

function resetModalToCreateMode() {
    editingTicketId = null;
    modalHeading.innerText = "Create ticket";
    createTicketBtn.innerText = "Create ticket";
    ticketInfo.reset();
    clearModalErrors();
}

function openModal() {
    if (activeProject === null) return;
    clearModalErrors();
    createTicketModal.classList.remove("close-modal");
    createTicketModalFlag = true;
    titleInput.focus();
}

function closeModal() {
    createTicketModal.classList.add("close-modal");
    createTicketModalFlag = false;
    resetModalToCreateMode();
    if (!openModalBtn.disabled) {
        openModalBtn.focus();
    }
}

// ============================================================================
// 7. TICKET MANAGEMENT — CREATE, EDIT, DELETE, STATUS TOGGLE (Tasks 2, 3, 4, 7)
// ============================================================================

// Check whether a ticket is marked completed (defaults missing status to pending)
function isTicketCompleted(ticket) {
    return ticket.status === "completed";
}

// Create a new ticket inside the active project (Tasks 2 & 7)
function createTicket(ticketData) {
    if (activeProject === null) return;

    const newTicket = {
        id: ticketId,
        title: ticketData.title,
        description: ticketData.description,
        priority: ticketData.priority,
        status: "pending" // Task 7: every new ticket starts as Pending
    };

    ticketId++;
    activeProject.tickites.push(newTicket);
    saveToStorage();
}

// Open modal in Edit mode prefilled with the selected ticket's details (Task 3)
function editTicket(id) {
    if (activeProject === null) return;

    const ticket = activeProject.tickites.find((t) => t.id === id);
    if (!ticket) return;

    editingTicketId = ticket.id;
    modalHeading.innerText = "Edit ticket";
    createTicketBtn.innerText = "Save changes";

    titleInput.value = ticket.title;
    descriptionInput.value = ticket.description;

    const priorityRadio = ticketInfo.querySelector(
        `input[name="priority"][value="${ticket.priority}"]`
    );
    if (priorityRadio) {
        priorityRadio.checked = true;
    }

    openModal();
}

// Confirm and delete a single ticket from the active project (Task 4)
function deleteTicket(id) {
    if (activeProject === null) return;

    const ticket = activeProject.tickites.find((t) => t.id === id);
    if (!ticket) return;

    const confirmed = window.confirm(
        `Are you sure you want to delete Ticket #${ticket.id} ("${ticket.title}")?`
    );
    if (!confirmed) return;

    activeProject.tickites = activeProject.tickites.filter((t) => t.id !== id);
    saveToStorage();
    renderTickets();
}

// Toggle a ticket between Pending and Completed without losing priority or edits (Task 7)
function toggleTicketStatus(id) {
    if (activeProject === null) return;

    const ticket = activeProject.tickites.find((t) => t.id === id);
    if (!ticket) return;

    ticket.status = isTicketCompleted(ticket) ? "pending" : "completed";
    saveToStorage();
    renderTickets();
}

// Handle Ticket Form submission for both Create and Edit modes (Tasks 2 & 3)
function handleTicketFormSubmit(e) {
    e.preventDefault();

    const formData = new FormData(ticketInfo);
    const validation = validateTicketForm(
        formData.get("title"),
        formData.get("description"),
        formData.get("priority")
    );

    if (!validation.isValid) {
        setFieldError(modalGeneralError, null, validation.errors.general);
        setFieldError(titleError, titleInput, validation.errors.title);
        setFieldError(descriptionError, descriptionInput, validation.errors.description);
        setFieldError(priorityError, null, validation.errors.priority);

        // Move focus to the first invalid control
        if (validation.errors.title) {
            titleInput.focus();
        } else if (validation.errors.description) {
            descriptionInput.focus();
        }
        return;
    }

    if (editingTicketId !== null) {
        // Update existing ticket in place (preserves ID and completion status)
        const existingTicket = activeProject.tickites.find(
            (t) => t.id === editingTicketId
        );
        if (existingTicket) {
            existingTicket.title = validation.cleanedData.title;
            existingTicket.description = validation.cleanedData.description;
            existingTicket.priority = validation.cleanedData.priority;
            if (!existingTicket.status) {
                existingTicket.status = "pending";
            }
            saveToStorage();
        }
    } else {
        createTicket(validation.cleanedData);
    }

    renderTickets();
    closeModal();
}

// ============================================================================
// 8. SEARCH, PRIORITY FILTER & TICKET RENDERING (Tasks 5, 6, 7)
// ============================================================================

// Build a single ticket card DOM element safely (using innerText for user content)
function createTicketNode(ticket) {
    const completed = isTicketCompleted(ticket);
    const statusLabel = completed ? "Completed" : "Pending";

    const ticketNode = document.createElement("div");
    ticketNode.classList.add("ticket-card", "priority-" + ticket.priority);
    if (completed) {
        ticketNode.classList.add("is-completed");
    }

    // Static template only; user strings are assigned via innerText below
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
            <label class="ticket-complete-toggle">
                <input class="complete-checkbox" type="checkbox" />
                <span class="complete-toggle-text"></span>
            </label>
            <div class="ticket-action-buttons">
                <button class="edit-ticket-btn secondary-btn" type="button">Edit</button>
                <button class="delete-ticket-btn" type="button">Delete</button>
            </div>
        </div>
    `;

    ticketNode.querySelector(".ticket-id").innerText = "Ticket #" + ticket.id;
    ticketNode.querySelector(".ticket-title").innerText = ticket.title;
    ticketNode.querySelector(".ticket-description").innerText = ticket.description;
    ticketNode.querySelector(".ticket-priority").innerText = ticket.priority;

    const statusBadge = ticketNode.querySelector(".ticket-status");
    statusBadge.innerText = statusLabel;
    statusBadge.classList.add(completed ? "status-completed" : "status-pending");

    const completeCheckbox = ticketNode.querySelector(".complete-checkbox");
    const completeToggleText = ticketNode.querySelector(".complete-toggle-text");
    completeCheckbox.checked = completed;
    completeToggleText.innerText = completed ? "Completed" : "Mark complete";

    completeCheckbox.addEventListener("change", () => {
        toggleTicketStatus(ticket.id);
    });

    ticketNode.querySelector(".edit-ticket-btn").addEventListener("click", () => {
        editTicket(ticket.id);
    });

    ticketNode.querySelector(".delete-ticket-btn").addEventListener("click", () => {
        deleteTicket(ticket.id);
    });

    return ticketNode;
}

// Render active project's tickets while applying search, priority filter, and stats
function renderTickets() {
    ticketList.innerHTML = "";
    if (activeProject === null) return;

    const allProjectTickets = activeProject.tickites;
    const totalCount = allProjectTickets.length;

    // Task 7: Completion summary always uses ALL tickets in the active project
    const completedCount = allProjectTickets.filter(isTicketCompleted).length;
    completionSummary.innerText = `${completedCount} of ${totalCount} tickets completed`;
    completionSummary.hidden = false;

    // Read current search query and priority filter without mutating stored tickets
    const query = searchInput.value.trim().toLowerCase();
    const selectedPriority = priorityFilter.value;

    const visibleTickets = allProjectTickets.filter((ticket) => {
        const matchesPriority =
            selectedPriority === "all" || ticket.priority === selectedPriority;

        const matchesSearch =
            query === "" ||
            ticket.title.toLowerCase().includes(query) ||
            ticket.description.toLowerCase().includes(query);

        return matchesPriority && matchesSearch;
    });

    // Task 6: Show visible tickets out of total tickets
    ticketCount.innerText = `Showing ${visibleTickets.length} of ${totalCount} tickets`;

    // Determine appropriate empty-state message when 0 tickets are visible
    if (visibleTickets.length === 0) {
        if (query !== "") {
            // Task 5 exact message when search yields no matches
            emptyState.innerText = "No matching tickets found";
        } else if (selectedPriority !== "all") {
            // Task 6 message when priority filter yields no matches
            emptyState.innerText = `No ${selectedPriority} priority tickets found in this project.`;
        } else {
            // Default empty project message
            emptyState.innerText = "No tickets in this project. Create your first ticket!";
        }
        emptyState.hidden = false;
    } else {
        emptyState.hidden = true;
    }

    visibleTickets.forEach((ticket) => {
        const ticketNode = createTicketNode(ticket);
        ticketList.appendChild(ticketNode);
    });
}

// ============================================================================
// 9. EVENT LISTENERS & INITIALIZATION
// ============================================================================

// Sidebar project creation
createProjectBtn.addEventListener("click", handleCreateProject);

projectNameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        handleCreateProject();
    }
});

projectNameInput.addEventListener("input", () => {
    if (!projectError.hidden) {
        setFieldError(projectError, projectNameInput, "");
    }
});

// Workspace project rename & delete
renameProjectBtn.addEventListener("click", openRenameForm);
renameProjectForm.addEventListener("submit", handleRenameProject);
cancelRenameBtn.addEventListener("click", () => {
    closeRenameForm();
    renameProjectBtn.focus();
});

renameProjectInput.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        e.stopPropagation();
        closeRenameForm();
        renameProjectBtn.focus();
    }
});

renameProjectInput.addEventListener("input", () => {
    if (!renameError.hidden) {
        setFieldError(renameError, renameProjectInput, "");
    }
});

deleteProjectBtn.addEventListener("click", handleDeleteProject);

// Search and Priority Filter live updates
searchInput.addEventListener("input", renderTickets);
priorityFilter.addEventListener("change", renderTickets);

// Ticket Modal open / close / submit
openModalBtn.addEventListener("click", () => {
    resetModalToCreateMode();
    openModal();
});

closeModalBtn.addEventListener("click", closeModal);

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && createTicketModalFlag) {
        closeModal();
    }
});

ticketInfo.addEventListener("submit", handleTicketFormSubmit);

titleInput.addEventListener("input", () => {
    if (!titleError.hidden) {
        setFieldError(titleError, titleInput, "");
    }
});

descriptionInput.addEventListener("input", () => {
    if (!descriptionError.hidden) {
        setFieldError(descriptionError, descriptionInput, "");
    }
});

// Initialize app from Local Storage on load
function initApp() {
    loadFromStorage();
    resetWorkspace();
    renderAllProjects();
}

initApp();
