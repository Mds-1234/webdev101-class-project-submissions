let allProjects = []
let activeProject = null;
let ticketId = 1;

// create
function createProject(name) {
    let newProject = {
        name,
        tickets: []
    };

    allProjects.push(newProject);
    return newProject;
}

// Return an empty message for a valid, already trimmed name.
function validateInput(name, ignoredProject = null) {
    if (name.length < 3 || name.length > 30) {
        return "Enter a project name with 3–30 characters.";
    }
    for (let project of allProjects) {
        if (project !== ignoredProject && project.name.toLowerCase() === name.toLowerCase()) {
            return "A project with this name already exists.";
        }
    }
    return "";
}

// dom
let projectList = document.querySelector(".projects");
let projectNameInput = document.querySelector(".project-name");
let projectError = document.querySelector(".project-error");
let ticketError = document.querySelector(".ticket-error");
let search = document.querySelector(".filters input");
let filterButtons = document.querySelectorAll(".priorities button");
let priorityFilter = "all";
let renameForm = document.querySelector(".rename-form");
let renameInput = renameForm.querySelector("input");
let renameError = renameForm.querySelector("small");
let summary = document.querySelector(".summary");
let projectActions = document.querySelector(".project-actions");
let modalHeading = document.querySelector("#modal-heading");
let editingTicket = null;

let activeProjectName = document.querySelector(".active-project-name");
let ticketList = document.querySelector(".tickets");
let ticketCount = document.querySelector(".ticket-count");
let emptyState = document.querySelector(".empty-state");

let createTicketModalFlag = false;
let createTicketModal = document.querySelector(".create-ticket-modal");
let closeModalBtn = document.querySelector(".close-modal-btn");
let openModalBtn = document.querySelector(".open-modal-btn");
let ticketInfo = document.querySelector(".ticket-input-form");
let createTicketBtn = document.querySelector(".create-ticket");

// create a project node
function createProjectNode(name) {
    let projectNode = document.createElement("li");
    let projectButton = document.createElement("button");
    projectButton.type = "button";
    projectButton.innerText = name;
    projectButton.setAttribute("aria-pressed", "false");
    projectNode.appendChild(projectButton);
    return projectNode;
}

// render projects
function renderProjects(name, project) {
    let projectNode = createProjectNode(name);
    projectList.appendChild(projectNode);

    projectNode.addEventListener("click", () => {
        selectProject(project, projectNode);
    });
}

document.querySelector(".project-form").addEventListener("submit", (event) => {
    event.preventDefault();
    let name = projectNameInput.value.trim();
    let error = validateInput(name);
    projectError.textContent = error;
    if (error) return;

    let project = createProject(name);
    renderProjects(name, project);
    projectNameInput.value = "";
    selectProject(project, projectList.lastElementChild);
});

function selectProject(project, projectNode) {
    activeProject = project;
    activeProjectName.textContent = project ? project.name : "Your workspace";
    openModalBtn.disabled = project === null;
    search.disabled = project === null;
    closeRename();
    search.value = "";
    setFilter("all");

    for (let node of projectList.children) {
        let selected = node === projectNode;
        node.classList.toggle("active-project", selected);
        node.querySelector("button").setAttribute("aria-pressed", selected);
    }
    saveData();
    renderTickets();
}

function closeRename() {
    renameForm.hidden = true;
    renameError.textContent = "";
    activeProjectName.hidden = false;
    projectActions.hidden = !activeProject;
}

document.querySelector(".rename-project").addEventListener("click", () => {
    activeProjectName.hidden = true;
    projectActions.hidden = true;
    renameForm.hidden = false;
    renameInput.value = activeProject.name;
    renameInput.focus();
    renameInput.select();
});

renameForm.querySelector(".secondary-btn").addEventListener("click", closeRename);
renameForm.addEventListener("keydown", event => {
    if (event.key === "Escape") closeRename();
});

renameForm.addEventListener("submit", event => {
    event.preventDefault();
    let name = renameInput.value.trim();
    let error = validateInput(name, activeProject);
    renameError.textContent = error;
    if (error) return;
    activeProject.name = name;
    activeProjectName.textContent = name;
    projectList.querySelector(".active-project button").textContent = name;
    closeRename();
    saveData();
});
document.querySelector(".delete-project").addEventListener("click", () => {
    if (!confirm("Delete " + activeProject.name + " and all its tickets?")) return;
    allProjects = allProjects.filter(project => project !== activeProject);
    projectList.querySelector(".active-project").remove();
    selectProject(null, null);
});

search.addEventListener("input", () => renderTickets());
function setFilter(priority) {
    priorityFilter = priority;
    for (let button of filterButtons) {
        button.disabled = !activeProject;
        button.setAttribute("aria-pressed", button.value === priority);
    }
}

for (let button of filterButtons) {
    button.addEventListener("click", () => {
        setFilter(button.value);
        renderTickets();
    });
}

// open and close modal
function openModal() {
    if (activeProject === null) return;
    createTicketModal.classList.remove("close-modal");
    createTicketModalFlag = true;
    document.querySelector('.app').inert = true;
    ticketInfo.querySelector("[name='title']").focus();
}

function closeModal() {
    createTicketModal.classList.add("close-modal");
    createTicketModalFlag = false;
    document.querySelector(".app").inert = false;
    editingTicket = null;
    modalHeading.textContent = "Create ticket";
    createTicketBtn.textContent = "Create ticket";
    ticketError.textContent = "";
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

// create ticket inside active project
function createTicket(ticketData) {
    if (activeProject === null) return;

    let newTicket = {
        id: ticketId,
        title: ticketData.title,
        description: ticketData.description,
        priority: ticketData.priority,
        completed: false
    };

    ticketId++;
    activeProject.tickets.push(newTicket);
}

ticketInfo.addEventListener("submit", (e) => {
    e.preventDefault();
    if (activeProject === null) return;

    const formData = new FormData(ticketInfo);
    const ticketData = Object.fromEntries(formData);
    ticketData.title = ticketData.title.trim();
    ticketData.description = ticketData.description.trim();

    if (ticketData.title.length < 3 || ticketData.title.length > 60) {
        ticketError.textContent = "Enter a title with 3–60 characters.";
        return;
    }
    if (ticketData.description.length < 5 || ticketData.description.length > 300) {
        ticketError.textContent = "Enter a description with 5–300 characters.";
        return;
    }
    if (!["high", "medium", "low"].includes(ticketData.priority)) {
        ticketError.textContent = "Select a priority.";
        return;
    }

    if (editingTicket) {
        editingTicket.title = ticketData.title;
        editingTicket.description = ticketData.description;
        editingTicket.priority = ticketData.priority;
    } else {
        createTicket(ticketData);
    }
    saveData();
    renderTickets();
    closeModal();
});

// create a ticket node
function createTicketNode(ticket) {
    let ticketNode = document.createElement("div");
    ticketNode.classList.add("ticket-card", "priority-" + ticket.priority);

    // Only static HTML here. Add user input using innerText.
    ticketNode.innerHTML = `
        <div class="ticket-header">
            <small>TICKET</small><span class="ticket-id"></span>
            <span class="ticket-priority"></span>
        </div>
        <div class="ticket-body">
            <h3 class="ticket-title"></h3>
            <p class="ticket-description"></p>
            <div class="ticket-actions">
                <label class="status"><input type="checkbox"> <span></span></label>
                <button class="edit-ticket-btn secondary-btn" type="button">Edit</button>
                <button class="delete-ticket-btn" type="button">Delete</button>
            </div>
        </div>
    `;

    ticketNode.querySelector(".ticket-id").innerText = "#" + ticket.id;
    ticketNode.querySelector(".ticket-title").innerText = ticket.title;
    ticketNode.querySelector(".ticket-description").innerText = ticket.description;
    ticketNode.querySelector(".ticket-priority").innerText = ticket.priority;

    let checkbox = ticketNode.querySelector(".status input");
    checkbox.checked = Boolean(ticket.completed);
    ticketNode.querySelector(".status span").textContent = ticket.completed ? "Completed" : "Pending";
    ticketNode.classList.toggle("completed", checkbox.checked);
    checkbox.addEventListener("change", () => {
        ticket.completed = checkbox.checked;
        saveData();
        renderTickets(ticket.id);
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

// Choose the earliest pending ticket at the highest visible priority.
let nextPanel = document.querySelector(".next");
let nextTicket = null;

function suggestTicket(visible) {
    nextTicket = null;
    for (let priority of ["high", "medium", "low"]) {
        nextTicket = visible.find(ticket => !ticket.completed && ticket.priority === priority);
        if (nextTicket) break;
    }
    nextPanel.hidden = !nextTicket;
    if (!nextTicket) return;
    nextPanel.querySelector("h3").textContent = nextTicket.title;
    nextPanel.querySelector("span").textContent =
        "Ticket #" + nextTicket.id + " · " + nextTicket.priority + " priority";
}

nextPanel.querySelector("button").addEventListener("click", () => {
    nextTicket.completed = true;
    saveData();
    renderTickets(nextTicket.id);
});

document.querySelector(".overview").addEventListener("click", () => selectProject(null, null));

function renderOverview() {
    let openTotal = 0;
    allProjects.forEach((project, index) => {
        let total = project.tickets.length;
        let done = project.tickets.filter(ticket => ticket.completed).length;
        let open = total - done;
        openTotal += open;

        let card = document.createElement("button");
        card.className = "ticket-card project-card";
        card.innerHTML = `
            <span class="ticket-header"><b></b>Open</span>
            <span class="ticket-body"><strong></strong><span class="details"></span></span>
        `;
        card.querySelector("b").textContent = open;
        card.querySelector("strong").textContent = project.name;
        card.querySelector(".details").textContent = total ? done + " of " + total + " completed" : "No tickets yet";
        if (total) {
            let bar = document.createElement("progress");
            bar.max = total;
            bar.value = done;
            bar.setAttribute("aria-label", project.name + " completion");
            card.querySelector(".ticket-body").appendChild(bar);
        }
        card.addEventListener("click", () => selectProject(project, projectList.children[index]));
        ticketList.appendChild(card);
    });
    if (allProjects.length) ticketCount.textContent = "Open tickets across all projects: " + openTotal;
}

// Filtering only changes what we display, never the stored tickets.
function renderTickets(changedId) {
    ticketList.innerHTML = "";
    ticketCount.textContent = "";
    summary.textContent = "";
    emptyState.hidden = false;
    let illustration = document.querySelector(".empty-art");
    document.querySelector(".overview").setAttribute("aria-pressed", !activeProject);
    document.querySelector(".filters").hidden = !activeProject;
    document.querySelector(".panel-heading h2").textContent = activeProject ? "Tickets" : "All projects";
    openModalBtn.hidden = !activeProject;
    illustration.hidden = allProjects.length > 0;
    if (!activeProject) {
        suggestTicket([]);
        emptyState.hidden = allProjects.length > 0;
        emptyState.textContent = "Enter a project name to start your first collection of tickets.";
        renderOverview();
        return;
    }

    let tickets = activeProject.tickets;
    let query = search.value.trim().toLowerCase();
    let visible = tickets.filter(ticket => {
        let matchesText = ticket.title.toLowerCase().includes(query) ||
            ticket.description.toLowerCase().includes(query);
        let matchesPriority = priorityFilter === "all" || ticket.priority === priorityFilter;
        return matchesText && matchesPriority;
    });

    let completed = tickets.filter(ticket => ticket.completed).length;
    summary.textContent = completed + " of " + tickets.length + " tickets completed";
    ticketCount.textContent = "Showing " + visible.length + " of " + tickets.length + " tickets";
    emptyState.textContent = tickets.length ? "No matching tickets found" :
        "No tickets yet. Create your first ticket.";
    emptyState.hidden = visible.length > 0;
    illustration.hidden = tickets.length > 0;
    suggestTicket(visible);
    for (let ticket of visible) {
        let card = createTicketNode(ticket);
        if (ticket.completed && ticket.id === changedId) card.classList.add("punched");
        ticketList.appendChild(card);
    }
}

function editTicket(id) {
    editingTicket = activeProject.tickets.find(ticket => ticket.id === id);
    ticketInfo.elements.title.value = editingTicket.title;
    ticketInfo.elements.description.value = editingTicket.description;
    ticketInfo.elements.priority.value = editingTicket.priority;
    modalHeading.textContent = "Edit ticket";
    createTicketBtn.textContent = "Save changes";
    openModal();
}

function deleteTicket(id) {
    if (!confirm("Delete ticket #" + id + "?")) return;
    activeProject.tickets = activeProject.tickets.filter(ticket => ticket.id !== id);
    saveData();
    renderTickets();
}

// Save the counter separately so deleting the latest ticket never reuses its ID.
function saveData() {
    let data = {
        projects: allProjects,
        nextId: ticketId,
        selected: allProjects.indexOf(activeProject)
    };
    try {
        localStorage.setItem("taskManager.workspace", JSON.stringify(data));
    } catch {
        document.querySelector(".storage-warning").hidden = false;
    }
}

function loadData() {
    let data;
    try {
        data = JSON.parse(localStorage.getItem("taskManager.workspace"));
    } catch {
        document.querySelector(".storage-warning").hidden = false;
        return;
    }
    if (!data) return;
    allProjects = data.projects;
    ticketId = data.nextId;
    allProjects.forEach(project => renderProjects(project.name, project));
    if (data.selected >= 0) {
        selectProject(allProjects[data.selected], projectList.children[data.selected]);
    }
}

loadData();
if (!activeProject) renderTickets();
