// Change this endpoint if your JSON Server uses another port or route.
const API_URL = "http://localhost:3000/products";

// LocalStorage key
const LS_KEY = "products_v1";

// ===== GLOBAL STATE =====
// Global array to store products
let products = [];

// ===== DOM REFERENCES =====
const productForm = document.querySelector("#productForm");
const nameInput = document.querySelector("#nameInput");
const priceInput = document.querySelector("#priceInput");
const statusInput = document.querySelector("#statusInput");

const productList = document.querySelector("#productList");
const emptyText = document.querySelector("#emptyText");
const alertBox = document.querySelector("#alertBox");

const btnPrompt = document.querySelector("#btnPrompt");
const btnClear = document.querySelector("#btnClear");

// ===== UTILITIES =====

/**
 * Shows dynamic messages (success / error) inside the DOM.
 * type: "success" | "danger" | "warning" | "info"
 */
function showAlert(message, type = "info") {
    alertBox.className = `alert alert-${type}`;
    alertBox.textContent = message;
    alertBox.classList.remove("d-none");

    // Auto-hide after 2.5 seconds
    setTimeout(() => {
        alertBox.classList.add("d-none");
    }, 2500);
}

/**
 * Validates input values before saving.
 */
function validateProduct(name, price) {
    const cleanName = String(name).trim();
    const cleanPrice = Number(price);

    if (!cleanName) return { ok: false, message: "El nombre no puede ir vacío." };
    if (Number.isNaN(cleanPrice)) return { ok: false, message: "El precio debe ser numérico." };
    if (cleanPrice < 0) return { ok: false, message: "El precio no puede ser negativo." };

    return { ok: true, message: "OK" };
}

/**
 * Generates a simple id for LocalStorage usage.
 */
function generateId() {
    return crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
}

// ===== LOCAL STORAGE =====

/**
 * Saves the global array into LocalStorage.
 */
function saveToLocalStorage() {
    localStorage.setItem(LS_KEY, JSON.stringify(products));
}

/**
 * Loads data from LocalStorage into the global array.
 */
function loadFromLocalStorage() {
    const data = localStorage.getItem(LS_KEY);
    products = data ? JSON.parse(data) : [];
}

// ===== RENDER =====

function renderProducts() {
    // Clear the list
    productList.innerHTML = "";

    if (products.length === 0) {
        emptyText.classList.remove("d-none");
        return;
    }

    emptyText.classList.add("d-none");

    products.forEach((p) => {
        // Create <li>
        const li = document.createElement("li");
        li.className = "list-group-item d-flex align-items-center justify-content-between gap-2";
        li.dataset.id = p.id; // data-id for event delegation

        // Left info container
        const left = document.createElement("div");
        left.className = "d-flex flex-column";

        const title = document.createElement("strong");
        title.textContent = p.name;

        const meta = document.createElement("small");
        meta.className = "text-muted meta-line";
        meta.textContent = `Precio: $${p.price} | Estado: ${p.status}`;

        left.appendChild(title);
        left.appendChild(meta);

        // Right buttons container
        const right = document.createElement("div");
        right.className = "d-flex gap-2";

        const btnEdit = document.createElement("button");
        btnEdit.className = "btn btn-sm btn-outline-secondary";
        btnEdit.textContent = "Editar";
        btnEdit.dataset.action = "edit";

        const btnDelete = document.createElement("button");
        btnDelete.className = "btn btn-sm btn-outline-danger";
        btnDelete.textContent = "Eliminar";
        btnDelete.dataset.action = "delete";

        right.appendChild(btnEdit);
        right.appendChild(btnDelete);

        li.appendChild(left);
        li.appendChild(right);

        // Append to DOM
        productList.appendChild(li);
    });
}

// ===== LOCAL CRUD =====

/**
 * Adds a product to the global array, saves it to LocalStorage and re-renders.
 */
function addProductLocal({ name, price, status }) {
    const newProduct = {
        id: generateId(),
        name: String(name).trim(),
        price: Number(price),
        status: status || "activo",
    };

    products.push(newProduct);
    saveToLocalStorage();
    renderProducts();

    return newProduct;
}

/**
 * Deletes a product by id.
 * Uses filter for simplicity.
 */
function deleteProductLocal(id) {
    products = products.filter((p) => p.id !== id);
    saveToLocalStorage();
    renderProducts();
}

/**
 * Updates a product by id.
 */
function updateProductLocal(id, newData) {
    products = products.map((p) => (p.id === id ? { ...p, ...newData } : p));
    saveToLocalStorage();
    renderProducts();
}

// ===== FETCH API =====

/**
 * GET: fetches products from the API.
 */
async function apiGetProducts() {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("Error GET: " + res.status);
    return await res.json();
}

/**
 * POST: creates a product in the API.
 */
async function apiCreateProduct(product) {
    const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(product),
    });
    if (!res.ok) throw new Error("Error POST: " + res.status);
    return await res.json();
}

/**
 * PUT: updates an existing product in the API.
 */
async function apiUpdateProduct(id, product) {
    const res = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(product),
    });
    if (!res.ok) throw new Error("Error PUT: " + res.status);
    return await res.json();
}

/**
 * DELETE: deletes a product in the API.
 */
async function apiDeleteProduct(id) {
    const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Error DELETE: " + res.status);
    return true;
}

// ===== EVENTS =====

// On page load: pull from LocalStorage and render
window.addEventListener("DOMContentLoaded", () => {
    loadFromLocalStorage();
    renderProducts();
    console.log("App ready. Products in LocalStorage:", products);
});

// Form submit: read values from DOM, validate, add and render
productForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const name = nameInput.value;
    const price = priceInput.value;
    const status = statusInput.value;

    const validation = validateProduct(name, price);
    if (!validation.ok) {
        console.error("error", validation.message);
        showAlert(validation.message, "danger");
        return;
    }

    const newProduct = addProductLocal({ name, price, status });
    console.log("Added", newProduct);
    showAlert("Producto agregado", "success");

    // Clear inputs
    nameInput.value = "";
    priceInput.value = "";
    statusInput.value = "activo";
});

// Button: add using prompt()
btnPrompt.addEventListener("click", () => {
    const name = prompt("Nombre del producto:");
    const price = prompt("Precio del producto:");
    const status = prompt("Estado (activo/inactivo):", "activo");

    const validation = validateProduct(name, price);
    if (!validation.ok) {
        console.error("error", validation.message);
        showAlert("Prompt inválido: " + validation.message, "danger");
        return;
    }

    const cleanStatus =
        String(status || "activo").toLowerCase() === "inactivo" ? "inactivo" : "activo";

    const newProduct = addProductLocal({ name, price, status: cleanStatus });
    console.log("Added with prompt", newProduct);
    showAlert("Agregado con prompt", "success");
});

// Event delegation for Edit / Delete buttons
productList.addEventListener("click", async (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    const li = e.target.closest("li");
    const id = li?.dataset?.id;
    const action = btn.dataset.action;

    if (!id) return;

    // DELETE 
    if (action === "delete") {
        deleteProductLocal(id);
        console.log("Deleted", id);
        showAlert("Eliminado", "warning");

        // Try DELETE 
        try {
            await apiDeleteProduct(id);
            console.log("DELETE API OK id:", id);
        } catch (err) {
            console.warn("Could not delete in API:", err.message);
        }
    }

    // EDIT 
    if (action === "edit") {
        const current = products.find((p) => p.id === id);
        if (!current) return;

        const newName = prompt("Nuevo nombre:", current.name);
        const newPrice = prompt("Nuevo precio:", String(current.price));
        const newStatus = prompt("Nuevo estado (activo/inactivo):", current.status);

        const validation = validateProduct(newName, newPrice);
        if (!validation.ok) {
            showAlert("Edición inválida: " + validation.message, "danger");
            return;
        }

        const cleanStatus =
            String(newStatus || "activo").toLowerCase() === "inactivo" ? "inactivo" : "activo";

        // Update local
        updateProductLocal(id, {
            name: String(newName).trim(),
            price: Number(newPrice),
            status: cleanStatus,
        });

        console.log("Updated id:", id);
        showAlert("Producto actualizado", "success");

        // Try PUT on API
        try {
            const updated = products.find((p) => p.id === id);
            await apiUpdateProduct(id, updated);
            console.log("PUT API OK:", updated);
        } catch (err) {
            console.warn("Could not update in API:", err.message);
        }
    }
});

// Button: clear everything 
btnClear.addEventListener("click", () => {
    products = [];
    saveToLocalStorage();
    renderProducts();
    console.log("Cleared all");
    showAlert("Se limpió la lista y el LocalStorage", "warning");
});
