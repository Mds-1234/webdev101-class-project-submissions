// ===== DATA =====
let allProjects = [];
let activeProject = null;
let ticketId = 1;
let editingTicketId = null; // null = creating a ticket, a number = editing that ticket

const STORAGE_KEY = "taskManagerData";

// ===== PAGE ELEMENTS =====
const projectList = document.querySelector(".projects");
const projectNameInput = document.querySelector(".project-name");
const createProjectBtn = document.querySelector(".create-project");
const projectError = document.querySelector(".project-error");
const activeProjectName = document.querySelector(".active-project-name");
const renameProjectBtn = document.querySelector(".rename-project-btn");
const deleteProjectBtn = document.querySelector(".delete-project-btn");

const ticketList = document.querySelector(".tickets");
const ticketCount = document.querySelector(".ticket-count");
const emptyState = document.querySelector(".empty-state");
const searchInput = document.querySelector(".search-input");
const priorityFilter = document.querySelector(".priority-filter");
const completionSummary = document.querySelector(".completion-summary");

const createTicketModal = document.querySelector(".create-ticket-modal");
const closeModalBtn = document.querySelector(".close-modal-btn");
const openModalBtn = document.querySelector(".open-modal-btn");
const modalHeading = document.querySelector("#modal-heading");
const ticketForm = document.querySelector(".ticket-input-form");
const submitTicketBtn = document.querySelector(".create-ticket");
const ticketError = document.querySelector(".ticket-error");

// ===== SAVE AND LOAD (Task 10) =====
function saveData() {
    // localStorage can only store text, so convert the data to text first
    const data = { projects: allProjects, nextTicketId: ticketId };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function loadData() {
    const savedText = localStorage.getItem(STORAGE_KEY);
    if (savedText === null) return; // first visit

    try {
        const data = JSON.parse(savedText); // text back into objects
        allProjects = data.projects;
        ticketId = data.nextTicketId;
    } catch (error) {
        console.log("Saved data is damaged, starting fresh.", error);
    }
}

// ===== VALIDATION (Tasks 1 and 2) =====
// Returns an error message, or "" if the name is fine.
// projectToSkip is used while renaming, so a project is not its own duplicate.
function validateProjectName(name, projectToSkip) {
    if (name === "") return "Project name cannot be empty.";
    if (name.length < 3 || name.length > 30) return "Project name must be 3-30 characters.";

    const duplicate = allProjects.some(
        (project) => project !== projectToSkip && project.name.toLowerCase() === name.toLowerCase()
    );
    if (duplicate) return "A project with this name already exists.";

    return "";
}

// Returns all problems with the ticket, one per line, or "" if there are none.
function validateTicket(ticket) {
    const errors = [];
    if (ticket.title.length < 3 || ticket.title.length > 60) {
        errors.push("Title must be 3-60 characters.");
    }
    if (ticket.description.length < 5 || ticket.description.length > 300) {
        errors.push("Description must be 5-300 characters.");
    }
    if (!["high", "medium", "low"].includes(ticket.priority)) {
        errors.push("Priority must be High, Medium or Low.");
    }
    return errors.join("\n");
}

// ===== PROJECTS =====
// Redraw the whole sidebar from the data
function renderProjects() {
    projectList.innerHTML = "";

    allProjects.forEach((project) => {
        const item = document.createElement("li");
        const button = document.createElement("button");
        const isActive = project === activeProject;

        button.type = "button";
        button.innerText = project.name;
        button.setAttribute("aria-pressed", String(isActive));
        if (isActive) item.classList.add("active-project");

        button.addEventListener("click", () => selectProject(project));

        item.appendChild(button);
        projectList.appendChild(item);
    });
}

// Pass null to go back to the "nothing selected" state
function selectProject(project) {
    activeProject = project;
    const nothingSelected = project === null;

    activeProjectName.innerText = nothingSelected ? "Select a project" : project.name;
    openModalBtn.disabled = nothingSelected;
    renameProjectBtn.disabled = nothingSelected;
    deleteProjectBtn.disabled = nothingSelected;
    searchInput.disabled = nothingSelected;
    priorityFilter.disabled = nothingSelected;

    // Switching projects resets search and filter
    searchInput.value = "";
    priorityFilter.value = "all";

    renderProjects();
    renderTickets();
}

function createProject() {
    const name = projectNameInput.value.trim();
    const error = validateProjectName(name, null);
    projectError.innerText = error;
    if (error !== "") return;

    allProjects.push({ name: name, tickets: [] });
    saveData();
    renderProjects();
    projectNameInput.value = "";
}

// Task 8
function renameProject() {
    if (activeProject === null) return;

    const answer = prompt("New project name:", activeProject.name);
    if (answer === null) return; // user pressed Cancel

    const name = answer.trim();
    const error = validateProjectName(name, activeProject);
    if (error !== "") {
        alert(error);
        return;
    }

    activeProject.name = name;
    activeProjectName.innerText = name;
    saveData();
    renderProjects();
}

// Task 9
function deleteProject() {
    if (activeProject === null) return;
    if (!confirm(`Delete "${activeProject.name}" and all its tickets?`)) return;

    allProjects = allProjects.filter((project) => project !== activeProject);
    saveData();
    selectProject(null);
}

// ===== TICKETS =====
// Tickets that match both the search and the priority filter (Tasks 5 and 6).
// filter() makes a new list, so the stored tickets are never changed.
function getVisibleTickets() {
    const query = searchInput.value.trim().toLowerCase();
    const priority = priorityFilter.value;

    return activeProject.tickets.filter((ticket) => {
        const matchesSearch =
            ticket.title.toLowerCase().includes(query) ||
            ticket.description.toLowerCase().includes(query);
        const matchesPriority = priority === "all" || ticket.priority === priority;
        return matchesSearch && matchesPriority;
    });
}

function renderTickets() {
    ticketList.innerHTML = "";

    if (activeProject === null) {
        ticketCount.innerText = "No active project";
        completionSummary.innerText = "";
        emptyState.innerText = "Create or select a project to view its tickets.";
        emptyState.hidden = false;
        return;
    }

    const total = activeProject.tickets.length;
    const visible = getVisibleTickets();
    const completed = activeProject.tickets.filter((ticket) => ticket.completed).length;

    ticketCount.innerText = `Showing ${visible.length} of ${total} tickets`;
    completionSummary.innerText = `${completed} of ${total} tickets completed`;

    emptyState.hidden = visible.length > 0;
    if (total === 0) {
        emptyState.innerText = "No tickets in this project. Create your first ticket!";
    } else if (searchInput.value.trim() !== "") {
        emptyState.innerText = "No matching tickets found";
    } else {
        emptyState.innerText = "No tickets match the selected filter.";
    }

    visible.forEach((ticket) => ticketList.appendChild(createTicketNode(ticket)));
}

function createTicketNode(ticket) {
    const node = document.createElement("div");
    node.classList.add("ticket-card", "priority-" + ticket.priority);
    if (ticket.completed) node.classList.add("completed");

    // Only static HTML here. Add user input using innerText.
    node.innerHTML = `
        <div class="ticket-header">
            <span class="ticket-id"></span>
            <span class="ticket-priority"></span>
        </div>
        <h3 class="ticket-title"></h3>
        <p class="ticket-description"></p>
        <p class="ticket-status"></p>
        <div class="ticket-actions">
            <button class="status-btn secondary-btn" type="button"></button>
            <button class="edit-ticket-btn secondary-btn" type="button">Edit</button>
            <button class="delete-ticket-btn" type="button">Delete</button>
        </div>
    `;

    node.querySelector(".ticket-id").innerText = "Ticket #" + ticket.id;
    node.querySelector(".ticket-priority").innerText = ticket.priority;
    node.querySelector(".ticket-title").innerText = ticket.title;
    node.querySelector(".ticket-description").innerText = ticket.description;
    node.querySelector(".ticket-status").innerText =
        "Status: " + (ticket.completed ? "Completed" : "Pending");
    node.querySelector(".status-btn").innerText =
        ticket.completed ? "Mark as Pending" : "Mark as Completed";

    node.querySelector(".status-btn").addEventListener("click", () => toggleStatus(ticket));
    node.querySelector(".edit-ticket-btn").addEventListener("click", () => editTicket(ticket.id));
    node.querySelector(".delete-ticket-btn").addEventListener("click", () => deleteTicket(ticket.id));

    return node;
}

// Task 7. A ticket with no "completed" value counts as pending.
function toggleStatus(ticket) {
    ticket.completed = !ticket.completed;
    saveData();
    renderTickets();
}

// Task 3
function editTicket(id) {
    const ticket = activeProject.tickets.find((item) => item.id === id);
    if (!ticket) return;

    openModal();
    editingTicketId = id;
    modalHeading.innerText = "Edit ticket";
    submitTicketBtn.innerText = "Save changes";

    ticketForm.elements.title.value = ticket.title;
    ticketForm.elements.description.value = ticket.description;
    ticketForm.elements.priority.value = ticket.priority;
}

// Task 4
function deleteTicket(id) {
    if (!confirm("Delete this ticket?")) return;

    activeProject.tickets = activeProject.tickets.filter((ticket) => ticket.id !== id);
    saveData();
    renderTickets();
}

// ===== MODAL =====
function openModal() {
    if (activeProject === null) return;
    createTicketModal.classList.remove("close-modal");
    ticketForm.elements.title.focus();
}

// Closing always throws away unsaved text and goes back to "create" mode
function closeModal() {
    createTicketModal.classList.add("close-modal");
    ticketForm.reset();
    ticketError.innerText = "";
    editingTicketId = null;
    modalHeading.innerText = "Create ticket";
    submitTicketBtn.innerText = "Create ticket";
    openModalBtn.focus();
}

// Runs for both creating and editing
function submitTicket(event) {
    event.preventDefault(); // stop the page from reloading
    if (activeProject === null) return;

    const formData = new FormData(ticketForm);
    const data = {
        title: (formData.get("title") || "").trim(),
        description: (formData.get("description") || "").trim(),
        priority: formData.get("priority")
    };

    const error = validateTicket(data);
    ticketError.innerText = error;
    if (error !== "") return; // keep the modal open with the typed text

    if (editingTicketId === null) {
        activeProject.tickets.push({ id: ticketId, ...data, completed: false });
        ticketId++;
    } else {
        const ticket = activeProject.tickets.find((item) => item.id === editingTicketId);
        Object.assign(ticket, data); // id and status stay the same
    }

    saveData();
    renderTickets();
    closeModal();
}

// ===== EVENTS =====
createProjectBtn.addEventListener("click", createProject);
projectNameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") createProject();
});
renameProjectBtn.addEventListener("click", renameProject);
deleteProjectBtn.addEventListener("click", deleteProject);
searchInput.addEventListener("input", renderTickets);
priorityFilter.addEventListener("change", renderTickets);
openModalBtn.addEventListener("click", openModal);
closeModalBtn.addEventListener("click", closeModal);
ticketForm.addEventListener("submit", submitTicket);
document.addEventListener("keydown", (e) => {
    const modalIsOpen = !createTicketModal.classList.contains("close-modal");
    if (e.key === "Escape" && modalIsOpen) closeModal();
});

// ===== START =====
loadData();
selectProject(null);
