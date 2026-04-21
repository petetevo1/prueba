// CasaSwap - App de intercambio de casas
// Almacenamiento en localStorage: sin backend.

const STORAGE_KEY = "casaswap:v1";
const SESSION_KEY = "casaswap:session";

const state = {
  route: { name: "browse", params: {} },
  data: loadData(),
  session: loadSession(),
};

// ----- Datos -----
function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try { return JSON.parse(raw); } catch (e) { /* fallthrough */ }
  }
  return seedData();
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
}

function loadSession() {
  const id = localStorage.getItem(SESSION_KEY);
  if (!id) return null;
  return state?.data?.users.find(u => u.id === id) || findUserById(id);
}

function findUserById(id) {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    return d.users.find(u => u.id === id) || null;
  } catch { return null; }
}

function saveSession(user) {
  if (user) {
    localStorage.setItem(SESSION_KEY, user.id);
    state.session = user;
  } else {
    localStorage.removeItem(SESSION_KEY);
    state.session = null;
  }
}

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function seedData() {
  const u1 = { id: uid(), name: "Lucía", email: "lucia@example.com", city: "Barcelona, España", createdAt: Date.now() };
  const u2 = { id: uid(), name: "Mateo", email: "mateo@example.com", city: "Buenos Aires, Argentina", createdAt: Date.now() };
  const u3 = { id: uid(), name: "Ana", email: "ana@example.com", city: "Lisboa, Portugal", createdAt: Date.now() };
  const houses = [
    {
      id: uid(), ownerId: u1.id,
      title: "Ático luminoso junto al mar",
      city: "Barcelona", country: "España",
      bedrooms: 2, guests: 4,
      description: "Bonito ático de 70m² con terraza, a 5 minutos de la playa de la Barceloneta. Ideal para parejas o familias pequeñas.",
      photo: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1200",
      availableFrom: "2026-06-01", availableTo: "2026-09-01",
      createdAt: Date.now(),
    },
    {
      id: uid(), ownerId: u2.id,
      title: "Loft moderno en Palermo",
      city: "Buenos Aires", country: "Argentina",
      bedrooms: 1, guests: 2,
      description: "Loft amplio en el corazón de Palermo Soho, rodeado de cafés y tiendas de diseño.",
      photo: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200",
      availableFrom: "2026-07-10", availableTo: "2026-08-20",
      createdAt: Date.now(),
    },
    {
      id: uid(), ownerId: u3.id,
      title: "Casa tradicional con vistas al Tajo",
      city: "Lisboa", country: "Portugal",
      bedrooms: 3, guests: 6,
      description: "Casa de tres plantas con azotea, vistas al río y barrio histórico lleno de vida.",
      photo: "https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=1200",
      availableFrom: "2026-05-15", availableTo: "2026-10-15",
      createdAt: Date.now(),
    },
  ];
  return {
    users: [u1, u2, u3],
    houses,
    requests: [], // { id, fromHouseId, toHouseId, fromUserId, toUserId, message, status, dates, createdAt }
  };
}

// ----- Router -----
function navigate(name, params = {}) {
  state.route = { name, params };
  render();
}

// ----- Utilidades DOM -----
function el(html) {
  const tpl = document.createElement("template");
  tpl.innerHTML = html.trim();
  return tpl.content.firstElementChild;
}
function tpl(id) {
  const t = document.getElementById(id);
  return t.content.firstElementChild.cloneNode(true);
}
function escapeHtml(s = "") {
  return String(s)
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}
function photoStyle(url) {
  return url ? `style="background-image:url('${escapeHtml(url)}')"` : "";
}

// ----- Modal -----
function openModal(contentNode) {
  const root = document.getElementById("modalRoot");
  const content = document.getElementById("modalContent");
  content.innerHTML = "";
  content.appendChild(contentNode);
  root.classList.remove("hidden");
}
function closeModal() {
  document.getElementById("modalRoot").classList.add("hidden");
}
document.addEventListener("click", (e) => {
  if (e.target.matches("[data-close]") || e.target.closest("[data-close-modal]")) {
    closeModal();
  }
});

// ----- Render principal -----
function render() {
  renderTopbar();
  const app = document.getElementById("app");
  app.innerHTML = "";

  if (!state.session) {
    app.appendChild(renderAuth());
    return;
  }

  switch (state.route.name) {
    case "browse": app.appendChild(renderBrowse()); break;
    case "my-houses": app.appendChild(renderMyHouses()); break;
    case "requests": app.appendChild(renderRequests()); break;
    case "house": app.appendChild(renderHouseDetail(state.route.params.id)); break;
    default: app.appendChild(renderBrowse());
  }
}

// ----- Topbar -----
function renderTopbar() {
  const nav = document.getElementById("mainNav");
  const userBox = document.getElementById("userBox");

  nav.innerHTML = "";
  if (!state.session) {
    userBox.innerHTML = "";
    return;
  }

  const items = [
    { key: "browse", label: "Explorar" },
    { key: "my-houses", label: "Mis casas" },
    { key: "requests", label: "Solicitudes" },
  ];
  items.forEach(item => {
    const btn = document.createElement("button");
    btn.textContent = item.label;
    if (state.route.name === item.key) btn.classList.add("active");
    btn.onclick = () => navigate(item.key);
    // contador de recibidas pendientes
    if (item.key === "requests") {
      const pending = state.data.requests.filter(r => r.toUserId === state.session.id && r.status === "pending").length;
      if (pending > 0) btn.textContent = `${item.label} (${pending})`;
    }
    nav.appendChild(btn);
  });

  const initials = state.session.name.slice(0, 1).toUpperCase();
  userBox.innerHTML = `
    <div class="avatar" title="${escapeHtml(state.session.email)}">${initials}</div>
    <span class="name">${escapeHtml(state.session.name)}</span>
    <button class="link" id="logoutBtn">Salir</button>
  `;
  userBox.querySelector("#logoutBtn").onclick = () => {
    saveSession(null);
    navigate("browse");
  };
}

// ----- Auth -----
function renderAuth() {
  const node = tpl("tpl-auth");
  const form = node.querySelector("#authForm");
  form.onsubmit = (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const email = data.email.trim().toLowerCase();
    let user = state.data.users.find(u => u.email.toLowerCase() === email);
    if (!user) {
      user = {
        id: uid(),
        name: data.name.trim(),
        email,
        city: data.city.trim(),
        createdAt: Date.now(),
      };
      state.data.users.push(user);
      saveData();
    }
    saveSession(user);
    navigate("browse");
  };
  return node;
}

// ----- Explorar -----
function renderBrowse() {
  const node = tpl("tpl-browse");
  const list = node.querySelector("#houseList");
  const search = node.querySelector("#searchInput");

  const paint = () => {
    const q = search.value.trim().toLowerCase();
    const items = state.data.houses
      .filter(h => h.ownerId !== state.session.id)
      .filter(h => {
        if (!q) return true;
        return (
          h.title.toLowerCase().includes(q) ||
          h.city.toLowerCase().includes(q) ||
          (h.country || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.createdAt - a.createdAt);
    list.innerHTML = "";
    if (items.length === 0) {
      list.appendChild(renderEmpty("🔎", "No hay casas que coincidan con la búsqueda."));
      return;
    }
    items.forEach(h => list.appendChild(houseCard(h)));
  };

  search.addEventListener("input", paint);
  paint();
  return node;
}

function houseCard(h) {
  const owner = state.data.users.find(u => u.id === h.ownerId);
  const card = el(`
    <div class="house-card">
      <div class="photo" ${photoStyle(h.photo)}>
        ${h.photo ? "" : '<div class="placeholder">🏠</div>'}
      </div>
      <div class="body">
        <div class="title">${escapeHtml(h.title)}</div>
        <div class="location">${escapeHtml(h.city)}${h.country ? ", " + escapeHtml(h.country) : ""}</div>
        <div class="meta">
          <span>🛏 ${h.bedrooms || 1} hab</span>
          <span>👥 ${h.guests || 2} huésp.</span>
          ${owner ? `<span>· ${escapeHtml(owner.name)}</span>` : ""}
        </div>
      </div>
    </div>
  `);
  card.onclick = () => navigate("house", { id: h.id });
  return card;
}

// ----- Mis casas -----
function renderMyHouses() {
  const node = tpl("tpl-my-houses");
  const list = node.querySelector("#myHousesList");
  const btn = node.querySelector("#newHouseBtn");
  btn.onclick = () => openHouseForm();

  const mine = state.data.houses.filter(h => h.ownerId === state.session.id);
  if (mine.length === 0) {
    list.appendChild(renderEmpty("🏠", "Aún no has añadido ninguna casa. ¡Añade la tuya para empezar a intercambiar!"));
  } else {
    mine.forEach(h => {
      const card = houseCard(h);
      list.appendChild(card);
    });
  }
  return node;
}

function openHouseForm(existing) {
  const isEdit = !!existing;
  const form = el(`
    <div>
      <h3>${isEdit ? "Editar casa" : "Añadir casa"}</h3>
      <form class="form" id="houseForm">
        <label>Título
          <input name="title" required value="${escapeHtml(existing?.title || "")}" placeholder="Ej: Casa acogedora en la montaña" />
        </label>
        <div class="row">
          <label>Ciudad
            <input name="city" required value="${escapeHtml(existing?.city || "")}" />
          </label>
          <label>País
            <input name="country" value="${escapeHtml(existing?.country || "")}" />
          </label>
        </div>
        <div class="row">
          <label>Habitaciones
            <input name="bedrooms" type="number" min="0" value="${existing?.bedrooms ?? 1}" />
          </label>
          <label>Huéspedes
            <input name="guests" type="number" min="1" value="${existing?.guests ?? 2}" />
          </label>
        </div>
        <label>Foto (URL)
          <input name="photo" type="url" value="${escapeHtml(existing?.photo || "")}" placeholder="https://…" />
        </label>
        <div class="row">
          <label>Disponible desde
            <input name="availableFrom" type="date" value="${existing?.availableFrom || ""}" />
          </label>
          <label>Hasta
            <input name="availableTo" type="date" value="${existing?.availableTo || ""}" />
          </label>
        </div>
        <label>Descripción
          <textarea name="description" placeholder="Cuéntanos sobre tu casa…">${escapeHtml(existing?.description || "")}</textarea>
        </label>
        <div style="display:flex;gap:0.5rem;justify-content:flex-end;flex-wrap:wrap;">
          ${isEdit ? '<button type="button" class="btn danger" id="deleteBtn">Eliminar</button>' : ""}
          <button type="button" class="btn" data-close-modal>Cancelar</button>
          <button class="btn primary" type="submit">${isEdit ? "Guardar" : "Publicar"}</button>
        </div>
      </form>
    </div>
  `);

  form.querySelector("#houseForm").onsubmit = (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    const payload = {
      title: data.title.trim(),
      city: data.city.trim(),
      country: data.country.trim(),
      bedrooms: Number(data.bedrooms) || 0,
      guests: Number(data.guests) || 1,
      photo: data.photo.trim(),
      availableFrom: data.availableFrom || "",
      availableTo: data.availableTo || "",
      description: data.description.trim(),
    };
    if (isEdit) {
      Object.assign(existing, payload);
    } else {
      state.data.houses.push({
        id: uid(),
        ownerId: state.session.id,
        createdAt: Date.now(),
        ...payload,
      });
    }
    saveData();
    closeModal();
    render();
  };

  if (isEdit) {
    form.querySelector("#deleteBtn").onclick = () => {
      if (!confirm("¿Eliminar esta casa? Se cancelarán sus solicitudes pendientes.")) return;
      state.data.houses = state.data.houses.filter(h => h.id !== existing.id);
      state.data.requests = state.data.requests.filter(r => r.fromHouseId !== existing.id && r.toHouseId !== existing.id);
      saveData();
      closeModal();
      navigate("my-houses");
    };
  }

  openModal(form);
}

// ----- Detalle de casa -----
function renderHouseDetail(id) {
  const node = tpl("tpl-house-detail");
  node.querySelector("#backBtn").onclick = () => history.length > 1 ? navigate("browse") : navigate("browse");

  const h = state.data.houses.find(x => x.id === id);
  const container = node.querySelector("#houseDetail");
  if (!h) {
    container.appendChild(renderEmpty("🙈", "Esta casa ya no está disponible."));
    return node;
  }
  const owner = state.data.users.find(u => u.id === h.ownerId);
  const isMine = h.ownerId === state.session.id;

  container.innerHTML = `
    <div class="hero" ${photoStyle(h.photo)}>${h.photo ? "" : "🏠"}</div>
    <h2>${escapeHtml(h.title)}</h2>
    <div class="muted">${escapeHtml(h.city)}${h.country ? ", " + escapeHtml(h.country) : ""}</div>
    <div class="meta" style="margin-top:.4rem;">
      <span class="badge">🛏 ${h.bedrooms || 1} habitaciones</span>
      <span class="badge">👥 Hasta ${h.guests || 2} huéspedes</span>
      ${h.availableFrom ? `<span class="badge">📅 ${escapeHtml(h.availableFrom)} → ${escapeHtml(h.availableTo || "—")}</span>` : ""}
    </div>
    <div class="owner">Publicado por <strong>${escapeHtml(owner?.name || "—")}</strong> · ${escapeHtml(owner?.city || "")}</div>
    <div class="actions" id="detailActions"></div>
    <div class="section-title">Descripción</div>
    <p>${escapeHtml(h.description || "Sin descripción.")}</p>
  `;

  const actions = container.querySelector("#detailActions");
  if (isMine) {
    const editBtn = el(`<button class="btn">✏️ Editar</button>`);
    editBtn.onclick = () => openHouseForm(h);
    actions.appendChild(editBtn);
  } else {
    const swapBtn = el(`<button class="btn primary">🔁 Proponer intercambio</button>`);
    swapBtn.onclick = () => openExchangeForm(h);
    actions.appendChild(swapBtn);
  }
  return node;
}

// ----- Intercambio -----
function openExchangeForm(targetHouse) {
  const myHouses = state.data.houses.filter(h => h.ownerId === state.session.id);
  if (myHouses.length === 0) {
    const m = el(`
      <div>
        <h3>Necesitas publicar tu casa</h3>
        <p class="muted">Antes de proponer un intercambio, añade al menos una casa tuya.</p>
        <div style="display:flex;gap:.5rem;justify-content:flex-end;">
          <button class="btn" data-close-modal>Cancelar</button>
          <button class="btn primary" id="goAdd">Añadir casa</button>
        </div>
      </div>
    `);
    m.querySelector("#goAdd").onclick = () => {
      closeModal();
      navigate("my-houses");
      setTimeout(() => openHouseForm(), 50);
    };
    openModal(m);
    return;
  }

  const options = myHouses.map(h =>
    `<option value="${h.id}">${escapeHtml(h.title)} — ${escapeHtml(h.city)}</option>`
  ).join("");

  const form = el(`
    <div>
      <h3>Proponer intercambio</h3>
      <p class="muted small">Propones un intercambio con <strong>${escapeHtml(targetHouse.title)}</strong> en ${escapeHtml(targetHouse.city)}.</p>
      <form class="form" id="swapForm">
        <label>Tu casa a intercambiar
          <select name="fromHouseId" required>${options}</select>
        </label>
        <div class="row">
          <label>Fecha inicio
            <input name="startDate" type="date" required />
          </label>
          <label>Fecha fin
            <input name="endDate" type="date" required />
          </label>
        </div>
        <label>Mensaje (opcional)
          <textarea name="message" placeholder="Cuéntale por qué te interesa su casa…"></textarea>
        </label>
        <div style="display:flex;gap:.5rem;justify-content:flex-end;">
          <button type="button" class="btn" data-close-modal>Cancelar</button>
          <button class="btn primary" type="submit">Enviar solicitud</button>
        </div>
      </form>
    </div>
  `);

  form.querySelector("#swapForm").onsubmit = (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    if (data.endDate < data.startDate) {
      alert("La fecha de fin debe ser posterior a la de inicio.");
      return;
    }
    state.data.requests.push({
      id: uid(),
      fromHouseId: data.fromHouseId,
      toHouseId: targetHouse.id,
      fromUserId: state.session.id,
      toUserId: targetHouse.ownerId,
      message: data.message.trim(),
      startDate: data.startDate,
      endDate: data.endDate,
      status: "pending",
      createdAt: Date.now(),
    });
    saveData();
    closeModal();
    alert("¡Solicitud enviada! Verás su estado en la sección de Solicitudes.");
    navigate("requests");
  };
  openModal(form);
}

// ----- Solicitudes -----
function renderRequests() {
  const node = tpl("tpl-requests");
  const tabs = node.querySelectorAll(".tab");
  const incoming = node.querySelector("#incomingList");
  const outgoing = node.querySelector("#outgoingList");

  tabs.forEach(t => {
    t.onclick = () => {
      tabs.forEach(x => x.classList.remove("active"));
      t.classList.add("active");
      const tab = t.dataset.tab;
      incoming.classList.toggle("hidden", tab !== "incoming");
      outgoing.classList.toggle("hidden", tab !== "outgoing");
    };
  });

  const incList = state.data.requests
    .filter(r => r.toUserId === state.session.id)
    .sort((a, b) => b.createdAt - a.createdAt);
  const outList = state.data.requests
    .filter(r => r.fromUserId === state.session.id)
    .sort((a, b) => b.createdAt - a.createdAt);

  if (incList.length === 0) incoming.appendChild(renderEmpty("📭", "No tienes solicitudes recibidas."));
  else incList.forEach(r => incoming.appendChild(requestCard(r, "incoming")));

  if (outList.length === 0) outgoing.appendChild(renderEmpty("📤", "No has enviado ninguna solicitud."));
  else outList.forEach(r => outgoing.appendChild(requestCard(r, "outgoing")));

  return node;
}

function requestCard(r, kind) {
  const fromHouse = state.data.houses.find(h => h.id === r.fromHouseId);
  const toHouse = state.data.houses.find(h => h.id === r.toHouseId);
  const otherUser = state.data.users.find(u => u.id === (kind === "incoming" ? r.fromUserId : r.toUserId));

  const statusBadge = {
    pending: '<span class="badge warn">Pendiente</span>',
    accepted: '<span class="badge success">Aceptada</span>',
    rejected: '<span class="badge danger">Rechazada</span>',
    cancelled: '<span class="badge">Cancelada</span>',
  }[r.status] || "";

  const thumb = (h) => `
    <div class="mini">
      <div class="thumb" ${photoStyle(h?.photo)}>${h?.photo ? "" : "🏠"}</div>
      <div>
        <div><strong>${escapeHtml(h?.title || "Casa eliminada")}</strong></div>
        <div class="muted small">${escapeHtml(h?.city || "")}</div>
      </div>
    </div>
  `;

  const card = el(`
    <div class="request">
      <div>
        <div class="swap">
          ${thumb(fromHouse)}
          <span class="arrow">⇄</span>
          ${thumb(toHouse)}
        </div>
        <div class="muted small" style="margin-top:.5rem;">
          ${kind === "incoming" ? "De" : "Para"} <strong>${escapeHtml(otherUser?.name || "—")}</strong>
          · 📅 ${escapeHtml(r.startDate)} → ${escapeHtml(r.endDate)}
          · ${statusBadge}
        </div>
        ${r.message ? `<div style="margin-top:.5rem;">${escapeHtml(r.message)}</div>` : ""}
      </div>
      <div class="request-actions"></div>
    </div>
  `);

  const actions = card.querySelector(".request-actions");
  if (kind === "incoming" && r.status === "pending") {
    const accept = el(`<button class="btn success">Aceptar</button>`);
    accept.onclick = () => updateRequest(r.id, "accepted");
    const reject = el(`<button class="btn danger">Rechazar</button>`);
    reject.onclick = () => updateRequest(r.id, "rejected");
    actions.append(accept, reject);
  } else if (kind === "outgoing" && r.status === "pending") {
    const cancel = el(`<button class="btn">Cancelar</button>`);
    cancel.onclick = () => updateRequest(r.id, "cancelled");
    actions.append(cancel);
  }
  return card;
}

function updateRequest(id, status) {
  const r = state.data.requests.find(x => x.id === id);
  if (!r) return;
  r.status = status;
  r.updatedAt = Date.now();
  saveData();
  render();
}

// ----- Empty state -----
function renderEmpty(icon, text) {
  return el(`
    <div class="empty">
      <div class="icon">${icon}</div>
      <div>${escapeHtml(text)}</div>
    </div>
  `);
}

// ----- Init -----
render();
