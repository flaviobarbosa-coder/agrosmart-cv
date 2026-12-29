// Elementos do formulário e da área onde o guia será apresentado.
const localitySelect = document.getElementById("localitySelect");
const cropOptions = document.getElementById("cropOptions");
const cropHidden = document.getElementById("cropSelect");
const searchForm = document.getElementById("searchForm");
const message = document.getElementById("formMessage");
const guideSection = document.getElementById("guideSection");
const menuToggle = document.getElementById("menuToggle");
const mainNavigation = document.getElementById("mainNavigation");

// A lista de culturas fica disponível para o restante do formulário.
let crops = [];

/**
 * Carrega as localidades e as culturas guardadas no servidor.
 * Assim, os dados apresentados no formulário vêm da base de dados.
 */
async function loadInitialData() {
  try {
    const [localitiesResponse, cropsResponse] = await Promise.all([
      fetch("/api/localities"),
      fetch("/api/crops")
    ]);

    if (!localitiesResponse.ok || !cropsResponse.ok) {
      throw new Error("Não foi possível carregar os dados.");
    }

    const localities = await localitiesResponse.json();
    crops = await cropsResponse.json();

    // Preenche a lista de localidades sem escrever os nomes manualmente no HTML.
    localitySelect.innerHTML = localities.map((locality) => {
      const municipality = locality.municipality
        ? ` · ${escapeHtml(locality.municipality)}`
        : "";

      return `<option value="${locality.id}">${escapeHtml(locality.name)}${municipality}</option>`;
    }).join("");

    // Cada cultura aparece como um botão para facilitar a escolha no telemóvel.
    cropOptions.innerHTML = crops.map((crop) => `
      <button type="button" class="crop-option" data-id="${crop.id}" aria-pressed="false">
        <span class="emoji">${escapeHtml(crop.icon || "🌱")}</span>
        <b>${escapeHtml(crop.name)}</b>
      </button>
    `).join("");

    addCropSelectionEvents();
  } catch (error) {
    localitySelect.innerHTML = '<option value="">Erro ao carregar</option>';
    cropOptions.innerHTML = '<p class="form-message">Não foi possível ligar à base de dados. Atualiza a página.</p>';
    console.error("Erro ao carregar os dados iniciais:", error);
  }
}

/** Adiciona o comportamento de seleção aos botões das culturas. */
function addCropSelectionEvents() {
  const cropButtons = cropOptions.querySelectorAll(".crop-option");

  cropButtons.forEach((button) => {
    button.addEventListener("click", () => {
      // Só pode existir uma cultura selecionada de cada vez.
      cropButtons.forEach((item) => {
        item.classList.remove("selected");
        item.setAttribute("aria-pressed", "false");
      });

      button.classList.add("selected");
      button.setAttribute("aria-pressed", "true");
      cropHidden.value = button.dataset.id;
      message.textContent = "";
    });
  });
}

/** Evita que texto vindo da base de dados seja interpretado como HTML. */
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[character]));
}

// Quando o formulário é enviado, pedimos ao servidor o guia escolhido.
searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!localitySelect.value || !cropHidden.value) {
    message.textContent = "Seleciona uma localidade e uma cultura para continuar.";
    return;
  }

  const submitButton = searchForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = "A carregar guia…";
  message.textContent = "";

  try {
    const query = new URLSearchParams({
      localityId: localitySelect.value,
      cropId: cropHidden.value
    });

    const response = await fetch(`/api/guides?${query.toString()}`);
    const guide = await response.json();

    if (!response.ok) {
      throw new Error(guide.error || "Não foi possível encontrar o guia.");
    }

    renderGuide(guide);
    guideSection.classList.remove("hidden");
    guideSection.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    message.textContent = error.message;
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = 'Ver guia de cultivo <span>→</span>';
  }
});

/** Coloca no ecrã os dados e as etapas do guia recebido da API. */
function renderGuide(guide) {
  document.getElementById("guideTitle").textContent = `Cultivo de ${guide.crop_name}`;
  document.getElementById("guideSubtitle").textContent = `${guide.locality_name} · ${guide.scientific_name || ""}`;
  document.getElementById("guideEmoji").textContent = guide.icon || "🌱";
  document.getElementById("plantingPeriod").textContent = guide.planting_period;
  document.getElementById("wateringText").textContent = guide.watering;
  document.getElementById("soilText").textContent = guide.soil_preparation || "Consultar orientação técnica local.";
  document.getElementById("careText").textContent = guide.care || "Acompanhar regularmente a cultura.";
  document.getElementById("sourceNote").textContent = guide.source_note || "Informação de apoio. Confirmar com técnicos agrícolas locais.";

  // As etapas são criadas a partir da informação enviada pela API.
  document.getElementById("visualSteps").innerHTML = guide.steps.map((step) => `
    <article class="visual-step">
      <span class="number">ETAPA ${String(step.step_number).padStart(2, "0")}</span>
      <div class="visual">${escapeHtml(step.visual || "🌱")}</div>
      <h4>${escapeHtml(step.title)}</h4>
      <p>${escapeHtml(step.description)}</p>
    </article>
  `).join("");
}

// O botão de impressão usa a folha de estilos específica para impressão.
document.getElementById("printButton").addEventListener("click", () => {
  window.print();
});

// Abre e fecha a navegação em ecrãs pequenos.
menuToggle.addEventListener("click", () => {
  const isOpen = mainNavigation.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
});

// Depois de escolher uma secção, o menu móvel fecha automaticamente.
mainNavigation.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    mainNavigation.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Abrir menu");
  });
});

// Inicia o preenchimento do formulário quando a página termina de carregar.
loadInitialData();
