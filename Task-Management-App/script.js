const $ = (selector) => document.querySelector(selector);

const projectInput = $("#projectInput");
const projectError = $("#projectError");
const searchInput = $("#searchInput");
const priorityFilter = $("#priorityFilter");
const titleInput = $("#titleInput");
const descInput = $("#descInput");
const priorityInput = $("#priorityInput");

let projects = JSON.parse(localStorage.getItem("projects")) || [];
let nextTicketId = Number(localStorage.getItem("nextTicketId")) || 1;
let activeProject = null;
let editingId = null;

function saveData() {
    localStorage.setItem("projects", JSON.stringify(projects));
    localStorage.setItem("nextTicketId", nextTicketId);
}

function validateProjectName(name, ignore) {
    if (name === "") return "Enter a project name.";

    if (name.length < 3 || name.length > 30) {
        return "Name must be 3 to 30 characters.";
    }

    for (let project of projects) {
        if (project !== ignore && project.name.toLowerCase() === name.toLowerCase()) {
            return "A project with this name already exists.";
        }
    }

    return "";
}

function validateTicket(title, description, priority) {
    if (title.length < 3 || title.length > 60) {
        return "Title must be 3 to 60 characters.";
    }

    if (description.length < 5 || description.length > 300) {
        return "Description must be 5 to 300 characters.";
    }

    if (!["High", "Medium", "Low"].includes(priority)) {
        return "Choose High, Medium or Low.";
    }

    return "";
}

function addProject() {
    const name = projectInput.value.trim();
    const error = validateProjectName(name);

    projectError.textContent = error;

    if (error) return;

    const project = {
        name: name,
        tickets: []
    };

    projects.push(project);
    projectInput.value = "";

    saveData();
    selectProject(project);
}

function selectProject(project) {
    activeProject = project;

    searchInput.value = "";
    priorityFilter.value = "All";
    projectError.textContent = "";

    render();
}

function renameProject() {
    let answer = prompt("New project name:", activeProject.name);

    while (answer !== null) {
        const name = answer.trim();
        const error = validateProjectName(name, activeProject);

        if (!error) {
            activeProject.name = name;
            saveData();
            render();
            return;
        }

        answer = prompt(error + " Try again:", answer);
    }
}

function deleteProject() {
    if (!confirm('Delete "' + activeProject.name + '" and all its tickets?')) {
        return;
    }

    projects.splice(projects.indexOf(activeProject), 1);

    saveData();
    selectProject(null);
}

function openModal(ticket) {
    if (!activeProject) return;

    $("#ticketForm").reset();
    $("#ticketError").textContent = "";

    editingId = ticket ? ticket.id : null;

    if (ticket) {
        titleInput.value = ticket.title;
        descInput.value = ticket.description;
        priorityInput.value = ticket.priority;
    }

    $("#modalTitle").textContent = ticket ? "Edit Ticket" : "New Ticket";
    $("#submitBtn").textContent = ticket ? "Save Changes" : "Create Ticket";

    $("#modal").classList.remove("hidden");
    titleInput.focus();
}

function closeModal() {
    $("#modal").classList.add("hidden");
    $("#ticketForm").reset();
    $("#ticketError").textContent = "";

    $("#modalTitle").textContent = "New Ticket";
    $("#submitBtn").textContent = "Create Ticket";

    editingId = null;
}

function saveTicket(event) {
    event.preventDefault();

    if (!activeProject) {
        $("#ticketError").textContent = "Select a project first.";
        return;
    }

    const title = titleInput.value.trim();
    const description = descInput.value.trim();
    const priority = priorityInput.value;

    const error = validateTicket(title, description, priority);

    $("#ticketError").textContent = error;

    if (error) return;

    if (editingId === null) {
        activeProject.tickets.push({
            id: nextTicketId,
            title: title,
            description: description,
            priority: priority,
            completed: false
        });

        nextTicketId++;
    } else {
        const ticket = activeProject.tickets.find((t) => t.id === editingId);

        if (!ticket) return;

        ticket.title = title;
        ticket.description = description;
        ticket.priority = priority;
    }

    saveData();
    closeModal();
    render();
}

function deleteTicket(id) {
    if (!confirm("Delete this ticket?")) return;

    activeProject.tickets = activeProject.tickets.filter((t) => t.id !== id);

    saveData();
    render();
}

function makeElement(tag, text, className) {
    const element = document.createElement(tag);

    element.textContent = text;

    if (className) {
        element.className = className;
    }

    return element;
}

function createCard(ticket) {
    const card = makeElement("div", "", "ticket " + ticket.priority);

    if (ticket.completed) {
        card.classList.add("completed");
    }

    const status = ticket.completed ? "Completed" : "Pending";

    const toggle = makeElement(
        "button",
        ticket.completed ? "Mark Pending" : "Mark Completed"
    );

    toggle.addEventListener("click", () => {
        ticket.completed = !ticket.completed;
        saveData();
        render();
    });

    const edit = makeElement("button", "Edit");

    edit.addEventListener("click", () => openModal(ticket));

    const remove = makeElement("button", "Delete", "danger");

    remove.addEventListener("click", () => deleteTicket(ticket.id));

    card.append(
        makeElement("h4", ticket.title),
        makeElement("p", ticket.description, "desc"),
        makeElement("p", "Priority: " + ticket.priority + " | Status: " + status),
        toggle,
        " ",
        edit,
        " ",
        remove
    );

    return card;
}

function render() {
    const list = $("#projectList");

    list.textContent = "";

    for (let project of projects) {
        const button = makeElement("button", project.name);

        if (project === activeProject) {
            button.classList.add("active");
        }

        button.addEventListener("click", () => selectProject(project));

        const item = document.createElement("li");
        item.append(button);
        list.append(item);
    }

    const controls = [
        "#renameBtn",
        "#deleteProjectBtn",
        "#newTicketBtn",
        "#searchInput",
        "#priorityFilter"
    ];

    for (let id of controls) {
        $(id).disabled = !activeProject;
    }

    const ticketList = $("#ticketList");

    ticketList.textContent = "";

    $("#projectHeading").textContent = activeProject
        ? activeProject.name
        : "Select a project";

    if (!activeProject) {
        $("#countText").textContent = "";
        $("#completionText").textContent = "";
        return;
    }

    const query = searchInput.value.trim().toLowerCase();
    const all = activeProject.tickets;

    const visible = all.filter((ticket) => {
        const matchesSearch =
            ticket.title.toLowerCase().includes(query) ||
            ticket.description.toLowerCase().includes(query);

        const matchesPriority =
            priorityFilter.value === "All" ||
            ticket.priority === priorityFilter.value;

        return matchesSearch && matchesPriority;
    });

    const done = all.filter((ticket) => ticket.completed).length;

    $("#countText").textContent =
        "Showing " + visible.length + " of " + all.length + " tickets";

    $("#completionText").textContent =
        done + " of " + all.length + " tickets completed";

    if (all.length === 0) {
        ticketList.append(
            makeElement("p", "No tickets yet. Select New Ticket to add one.")
        );
    } else if (visible.length === 0) {
        ticketList.append(
            makeElement("p", "No matching tickets found")
        );
    }

    for (let ticket of visible) {
        ticketList.append(createCard(ticket));
    }
}

$("#addProjectBtn").addEventListener("click", addProject);

projectInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addProject();
});

$("#renameBtn").addEventListener("click", renameProject);
$("#deleteProjectBtn").addEventListener("click", deleteProject);
$("#newTicketBtn").addEventListener("click", () => openModal());
$("#cancelBtn").addEventListener("click", closeModal);

$("#ticketForm").addEventListener("submit", saveTicket);

$("#modal").addEventListener("click", (e) => {
    if (e.target.id === "modal") closeModal();
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
});

searchInput.addEventListener("input", render);
priorityFilter.addEventListener("change", render);

render();