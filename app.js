const API_URL = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/prix-des-carburants-en-france-flux-instantane-v2/records";

const statusEl = document.getElementById("status");
const stationsEl = document.getElementById("stations");
const noticeEl = document.getElementById("notice");
const refreshButton = document.getElementById("refresh");

function showStatus(message, loading = false) {
  statusEl.hidden = false;
  statusEl.style.display = "";
  statusEl.replaceChildren();

  if (loading) {
    const spinner = document.createElement("span");
    spinner.className = "spinner";
    spinner.setAttribute("aria-hidden", "true");
    statusEl.appendChild(spinner);
  }

  const text = document.createElement("span");
  text.textContent = message;
  statusEl.appendChild(text);
}

function hideStatus() {
  statusEl.hidden = true;
  statusEl.style.display = "none";
}

function priceColor(price, ranges) {
  const match = ranges.find(
    range => range.max === null || price <= range.max
  );

  return match?.color || "";
}

function formatPrice(value) {
  return Number(value).toFixed(3).replace(".", ",") + " €/L";
}

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return "Mis à jour le " + new Intl.DateTimeFormat("fr-FR", {
    timeZone: "UTC",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).format(date);
}

function dateFreshness(value) {
  if (!value) return "stale";
  const age = Date.now() - new Date(value).getTime();
  const hours = age / (1000 * 60 * 60);
  if (hours < 24) return "fresh";
  if (hours < 72) return "aging";
  return "stale";
}

function hasE10(record) {
  const price = Number(record.e10_prix);
  const available = Array.isArray(record.carburants_disponibles)
    ? record.carburants_disponibles
    : [];
  const temporary = Array.isArray(record.carburants_rupture_temporaire)
    ? record.carburants_rupture_temporaire
    : [];

  return (Number.isFinite(price) && price > 0)
    || record.e10_rupture_type === "temporaire"
    || available.includes("E10")
    || temporary.includes("E10");
}

function renderStations(apiRecords, config, colors) {
  const byId = new Map(apiRecords.map(record => [String(record.id), record]));

  const rows = config.stations.map(station => {
    const record = byId.get(String(station.id));
    if (!record || !hasE10(record)) return null;

    const price = Number(record.e10_prix);
    if (record.e10_rupture_type === "temporaire") {
      return { station, record, type: "outage" };
    }
    if (!Number.isFinite(price) || price <= 0) {
      return { station, record, type: "unavailable" };
    }
    return { station, record, type: "price", price };
  }).filter(Boolean);

  rows.sort((a, b) => {
    const order = { price: 0, outage: 1, unavailable: 2 };
    if (order[a.type] !== order[b.type]) return order[a.type] - order[b.type];
    if (a.type === "price") return a.price - b.price;
    return a.station.name.localeCompare(b.station.name, "fr");
  });

  stationsEl.replaceChildren();

  if (rows.length === 0) {
    showStatus("Aucune des stations configurées ne remonte actuellement de disponibilité SP95-E10.");
    return;
  }

  for (const row of rows) {
    const item = document.createElement("article");
    item.className = "station";

    const details = document.createElement("div");
    details.className = "station-details";

    const name = document.createElement("div");
    name.className = "station-name";
    name.textContent = row.station.name;
    details.appendChild(name);

    if (row.record.e10_maj) {
      const updated = document.createElement("span");
      updated.className = "updated " + dateFreshness(row.record.e10_maj);
      updated.textContent = formatDate(row.record.e10_maj);
      details.appendChild(updated);
    }

    const value = document.createElement("span");
    value.className = "price";
    if (row.type === "price") {
      value.textContent = formatPrice(row.price);
      const color = priceColor(row.price, colors.ranges);
      if (color) value.style.backgroundColor = color;
    } else if (row.type === "outage") {
      value.textContent = "Rupture";
      value.classList.add("outage");
    } else {
      value.textContent = "Indisponible";
      value.classList.add("unavailable");
    }

    item.append(details, value);
    stationsEl.appendChild(item);
  }

  hideStatus();
}

async function loadData() {
  refreshButton.disabled = true;
  stationsEl.replaceChildren();
  showStatus("Chargement des prix SP95-E10…", true);
  noticeEl.hidden = true;

  try {
    const [stationsResponse, colorsResponse] = await Promise.all([
      fetch("data/stations.json"),
      fetch("data/colors.json")
    ]);

    if (!stationsResponse.ok || !colorsResponse.ok) {
      throw new Error("Impossible de charger les fichiers de configuration.");
    }

    const config = await stationsResponse.json();
    const colors = await colorsResponse.json();

    if (!Array.isArray(config.stations) || !Array.isArray(colors.ranges)) {
      throw new Error("Configuration JSON invalide.");
    }

    // Requête limitée aux identifiants présents dans stations.json.
    // Aucune recherche géographique ni découverte automatique de stations.
    const ids = config.stations.map(station => station.id).join(",");
    if (ids.length === 0) {
      renderStations([], config, colors);
      return;
    }

    const params = new URLSearchParams({
      where: `id IN (${ids})`,
      select: "id,e10_prix,e10_maj,e10_rupture_type,e10_rupture_debut",
      limit: "100"
    });

    const response = await fetch(`${API_URL}?${params.toString()}`);
    if (!response.ok) throw new Error(`Erreur API : ${response.status}`);
    const data = await response.json();

    renderStations(data.results || [], config, colors);
  } catch (error) {
    console.error(error);
    stationsEl.replaceChildren();
    hideStatus();
    noticeEl.textContent = location.protocol === "file:"
      ? "Pour charger les fichiers JSON et les prix, lancez le projet avec un serveur local (par exemple Live Server) ou publiez-le sur GitHub Pages."
      : "Impossible de charger les prix. Vérifiez votre connexion puis réessayez.";
    noticeEl.hidden = false;
  } finally {
    refreshButton.disabled = false;
  }
}

refreshButton.addEventListener("click", loadData);
loadData();
