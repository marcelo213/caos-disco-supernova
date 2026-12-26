/* ==========================================================================
   Caos Disco — Supernova 2027 | Embudo interactivo, Checkout y Pase QR Real
   ========================================================================== */

const STORAGE_KEY_PASSES = "caos_disco_passes_v1";
const WHATSAPP_NUMBER = "51999888777";
const YAPE_NUMBER = "999888777";
const MAX_QUANTITY = 10;

const TIERS = {
  general: {
    id: "general",
    name: "Entrada General",
    price: 40,
  },
  vip: {
    id: "vip",
    name: "Zona VIP",
    price: 80,
  },
  box: {
    id: "box",
    name: "Box Caos (6 personas)",
    price: 450,
  },
};

const state = {
  view: "landing",
  tierId: "general",
  quantity: 1,
  paymentMethod: "yape",
  currentPass: null,
};

let savedPasses = loadSavedPasses();
let toastTimer = null;

/* --------------------------------------------------------------------------
   1. Utilidades de formato, almacenamiento y generación de códigos
   -------------------------------------------------------------------------- */

function formatSoles(amount) {
  return `S/ ${Number(amount).toFixed(2)}`;
}

function getSelectedTier() {
  return TIERS[state.tierId] || TIERS.general;
}

function getTotalAmount() {
  return getSelectedTier().price * state.quantity;
}

function loadSavedPasses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PASSES);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistSavedPasses() {
  try {
    localStorage.setItem(STORAGE_KEY_PASSES, JSON.stringify(savedPasses));
  } catch {
    // Ignora si localStorage no está disponible
  }
}

function generateTicketCode() {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `CAOS-2027-${randomDigits}`;
}

function buildQrSvg(payload) {
  if (typeof window.qrcode === "function") {
    const qr = window.qrcode(0, "M");
    qr.addData(payload);
    qr.make();
    return qr.createSvgTag({ scalable: true, margin: 1 });
  }
  // Fallback visual limpio si el navegador está sin conexión al CDN
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="Código QR">
    <rect width="100" height="100" fill="#ffffff"/>
    <rect x="8" y="8" width="24" height="24" fill="#0E0E11"/><rect x="13" y="13" width="14" height="14" fill="#ffffff"/><rect x="16" y="16" width="8" height="8" fill="#0E0E11"/>
    <rect x="68" y="8" width="24" height="24" fill="#0E0E11"/><rect x="73" y="13" width="14" height="14" fill="#ffffff"/><rect x="76" y="16" width="8" height="8" fill="#0E0E11"/>
    <rect x="8" y="68" width="24" height="24" fill="#0E0E11"/><rect x="13" y="73" width="14" height="14" fill="#ffffff"/><rect x="16" y="76" width="8" height="8" fill="#0E0E11"/>
    <rect x="42" y="14" width="8" height="8" fill="#0E0E11"/><rect x="54" y="24" width="8" height="8" fill="#0E0E11"/>
    <rect x="40" y="40" width="20" height="20" fill="#0E0E11"/><rect x="45" y="45" width="10" height="10" fill="#ffffff"/>
    <rect x="14" y="44" width="14" height="8" fill="#0E0E11"/><rect x="70" y="46" width="16" height="8" fill="#0E0E11"/>
    <rect x="44" y="72" width="10" height="16" fill="#0E0E11"/><rect x="66" y="68" width="20" height="10" fill="#0E0E11"/>
    <rect x="76" y="82" width="12" height="10" fill="#0E0E11"/>
  </svg>`;
}

function showToast(message) {
  const toastEl = document.getElementById("toast");
  if (!toastEl) return;

  toastEl.textContent = message;
  toastEl.classList.remove("opacity-0", "-translate-y-2");
  toastEl.classList.add("opacity-100", "translate-y-0");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add("opacity-0", "-translate-y-2");
    toastEl.classList.remove("opacity-100", "translate-y-0");
  }, 2200);
}

/* --------------------------------------------------------------------------
   2. Referencias al DOM
   -------------------------------------------------------------------------- */

const views = {
  landing: document.getElementById("view-landing"),
  entradas: document.getElementById("view-entradas"),
  checkout: document.getElementById("view-checkout"),
};

// Entradas y sincronización móvil + escritorio
const tierCards = document.querySelectorAll(".tier-card");
const qtyMinusBtn = document.getElementById("qty-minus-btn");
const qtyPlusBtn = document.getElementById("qty-plus-btn");
const qtyValueEl = document.getElementById("qty-value");
const qtyUnitHintEl = document.getElementById("qty-unit-hint");

const syncSummaryLabels = document.querySelectorAll('[data-sync="summary-label"]');
const syncTotalAmounts = document.querySelectorAll('[data-sync="total-amount"]');
const syncDockTotals = document.querySelectorAll('[data-sync="dock-total-label"]');
const syncConfirmLabels = document.querySelectorAll('[data-sync="confirm-label"]');
const syncWhatsappReserveLinks = document.querySelectorAll('[data-sync="whatsapp-reserve"]');
const syncCheckoutHelpLinks = document.querySelectorAll('[data-sync="checkout-help-wa"]');
const confirmCheckoutBtns = document.querySelectorAll('[data-action="confirm-checkout"]');

const inputName = document.getElementById("input-name");
const inputDni = document.getElementById("input-dni");
const inputPhone = document.getElementById("input-phone");
const inputYapeCode = document.getElementById("input-yape-code");
const inputCardNumber = document.getElementById("input-card-number");
const inputCardExpiry = document.getElementById("input-card-expiry");
const inputCardCvv = document.getElementById("input-card-cvv");
const formErrorMsg = document.getElementById("form-error-msg");

const tabYape = document.getElementById("checkout-tab-yape");
const tabCard = document.getElementById("checkout-tab-card");
const panelYape = document.getElementById("checkout-panel-yape");
const panelCard = document.getElementById("checkout-panel-card");
const yapeQrBox = document.getElementById("yape-qr-box");
const copyYapeBtn = document.getElementById("copy-yape-btn");

// Modales de pase y mis pases
const successDialog = document.getElementById("success-dialog");
const closeSuccessBtn = document.getElementById("close-success-btn");
const passQrContainer = document.getElementById("pass-qr-container");
const passCodeEl = document.getElementById("pass-code");
const passAttendeeEl = document.getElementById("pass-attendee");
const passDniEl = document.getElementById("pass-dni");
const passTierEl = document.getElementById("pass-tier");
const passTotalEl = document.getElementById("pass-total");
const passWaLink = document.getElementById("pass-wa-link");
const downloadPassBtn = document.getElementById("download-pass-btn");

const myPassesBtns = document.querySelectorAll(".open-my-passes-btn");
const myPassesBadgeTexts = document.querySelectorAll(".my-passes-badge-text");
const myPassesDialog = document.getElementById("my-passes-dialog");
const myPassesList = document.getElementById("my-passes-list");
const closeMyPassesBtn = document.getElementById("close-my-passes-btn");
const closeMyPassesFooterBtn = document.getElementById("close-my-passes-footer-btn");
const clearPassesBtn = document.getElementById("clear-passes-btn");

/* --------------------------------------------------------------------------
   3. Navegación entre vistas (Embudo -> Entradas -> Checkout)
   -------------------------------------------------------------------------- */

function navigateTo(viewName, { pushHash = true } = {}) {
  if (!views[viewName]) return;
  state.view = viewName;

  Object.entries(views).forEach(([key, el]) => {
    el.hidden = key !== viewName;
  });

  if (pushHash && window.location.hash !== `#${viewName}`) {
    window.history.pushState(null, "", `#${viewName}`);
  }

  if (viewName === "checkout") {
    renderYapeQr();
  }

  window.scrollTo({ top: 0, behavior: "instant" });
}

document.addEventListener("click", (event) => {
  const navBtn = event.target.closest("[data-nav]");
  if (navBtn) {
    navigateTo(navBtn.dataset.nav);
    return;
  }

  const pickTierBtn = event.target.closest("[data-pick-tier]");
  if (pickTierBtn) {
    state.tierId = pickTierBtn.dataset.pickTier;
    renderOrderState();
    navigateTo("entradas");
    showToast(`${getSelectedTier().name} seleccionada`);
  }
});

window.addEventListener("hashchange", () => {
  const target = window.location.hash.replace("#", "") || "landing";
  if (views[target]) {
    navigateTo(target, { pushHash: false });
  }
});

/* --------------------------------------------------------------------------
   4. Cuenta regresiva en tiempo real (Preventa Supernova)
   -------------------------------------------------------------------------- */

function initCountdown() {
  const dEl = document.getElementById("cd-days");
  const hEl = document.getElementById("cd-hours");
  const mEl = document.getElementById("cd-mins");
  const sEl = document.getElementById("cd-secs");

  function getNextNewYearTarget() {
    const now = new Date();
    const candidate = new Date("2026-12-31T23:00:00-05:00");
    if (candidate.getTime() > now.getTime()) {
      return candidate.getTime();
    }
    // Si ya pasó 2026, apunta automáticamente al próximo 31 de diciembre
    return new Date(`${now.getFullYear()}-12-31T23:00:00-05:00`).getTime();
  }

  const target = getNextNewYearTarget();
  const pad = (n) => String(Math.max(0, n)).padStart(2, "0");

  function tick() {
    const diff = Math.max(0, target - Date.now());
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);

    if (dEl) dEl.textContent = pad(days);
    if (hEl) hEl.textContent = pad(hours);
    if (mEl) mEl.textContent = pad(mins);
    if (sEl) sEl.textContent = pad(secs);
  }

  tick();
  setInterval(tick, 1000);
}

/* --------------------------------------------------------------------------
   5. Selector de entradas, cantidad y sincronización con Checkout/WhatsApp
   -------------------------------------------------------------------------- */

function renderOrderState() {
  const tier = getSelectedTier();
  const total = getTotalAmount();
  const totalText = formatSoles(total);
  const unitText = formatSoles(tier.price);
  const summaryLabel = `${tier.name} × ${state.quantity}`;

  // Actualizar tarjetas de zona
  tierCards.forEach((card) => {
    const isSelected = card.dataset.tierId === state.tierId;
    card.setAttribute("aria-checked", String(isSelected));
    card.classList.toggle("border-primary", isSelected);
    card.classList.toggle("bg-surface-container-high", isSelected);
    card.classList.toggle("border-outline-variant", !isSelected);
    card.classList.toggle("bg-surface-container", !isSelected);

    const icon = card.querySelector(".tier-check");
    if (icon) {
      icon.textContent = isSelected ? "check_circle" : "radio_button_unchecked";
      icon.classList.toggle("text-primary", isSelected);
      icon.classList.toggle("text-on-surface-variant", !isSelected);
      icon.style.fontVariationSettings = isSelected ? "'FILL' 1" : "'FILL' 0";
    }

    const priceEl = card.querySelector(".tier-price-text");
    if (priceEl) {
      priceEl.classList.toggle("text-primary", isSelected);
      priceEl.classList.toggle("text-on-surface", !isSelected);
    }
  });

  // Cantidad
  qtyValueEl.textContent = String(state.quantity);
  qtyUnitHintEl.textContent = `${tier.name} · ${unitText} c/u`;
  qtyMinusBtn.disabled = state.quantity <= 1;
  qtyPlusBtn.disabled = state.quantity >= MAX_QUANTITY;

  // Sincronización móvil + escritorio (Entradas y Checkout)
  syncSummaryLabels.forEach((el) => {
    el.textContent = summaryLabel;
  });
  syncTotalAmounts.forEach((el) => {
    el.textContent = totalText;
  });
  syncDockTotals.forEach((el) => {
    el.textContent = `Total: ${totalText}`;
  });
  syncConfirmLabels.forEach((el) => {
    el.textContent = `Confirmar pago ${totalText}`;
  });

  // Enlaces WhatsApp dinámicos
  const reserveMsg = encodeURIComponent(
    `Hola Caos Disco, quiero reservar ${summaryLabel} (${totalText}) para CAOS - SUPERNOVA 2027.`
  );
  syncWhatsappReserveLinks.forEach((link) => {
    link.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${reserveMsg}`;
  });

  const helpMsg = encodeURIComponent(
    `Hola Caos Disco, tengo una duda con mi pago de ${summaryLabel} (${totalText}) para Supernova 2027.`
  );
  syncCheckoutHelpLinks.forEach((link) => {
    link.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${helpMsg}`;
  });
}

tierCards.forEach((card) => {
  const choose = () => {
    state.tierId = card.dataset.tierId;
    renderOrderState();
  };
  card.addEventListener("click", choose);
  card.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose();
    }
  });
});

qtyMinusBtn.addEventListener("click", () => {
  if (state.quantity > 1) {
    state.quantity -= 1;
    renderOrderState();
  }
});

qtyPlusBtn.addEventListener("click", () => {
  if (state.quantity < MAX_QUANTITY) {
    state.quantity += 1;
    renderOrderState();
  }
});

/* --------------------------------------------------------------------------
   6. Checkout: Pestañas Yape/Tarjeta, formato de inputs y validación real
   -------------------------------------------------------------------------- */

function renderYapeQr() {
  if (!yapeQrBox) return;
  const total = getTotalAmount().toFixed(2);
  const yapePayload = `YAPE|${YAPE_NUMBER}|CAOS DISCO SAC|PEN|${total}|SUPERNOVA2027`;
  yapeQrBox.innerHTML = buildQrSvg(yapePayload);
}

function switchPaymentTab(method) {
  state.paymentMethod = method;
  const isYape = method === "yape";

  tabYape.setAttribute("aria-selected", String(isYape));
  tabCard.setAttribute("aria-selected", String(!isYape));

  const activeCls =
    "rounded-md py-3 px-gutter-sm font-label text-label-lg bg-yape-container text-on-yape-container border border-yape flex items-center justify-center gap-gutter-xs transition-colors duration-state-change ease-state-change";
  const inactiveCls =
    "rounded-md py-3 px-gutter-sm font-label text-label-lg bg-surface-container text-on-surface-variant border border-outline-variant flex items-center justify-center gap-gutter-xs transition-colors duration-state-change ease-state-change";

  tabYape.className = isYape ? activeCls : inactiveCls;
  tabCard.className = !isYape ? activeCls : inactiveCls;

  panelYape.hidden = !isYape;
  panelCard.hidden = isYape;
  hideFormError();
}

tabYape.addEventListener("click", () => switchPaymentTab("yape"));
tabCard.addEventListener("click", () => switchPaymentTab("card"));

copyYapeBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(YAPE_NUMBER);
    showToast("Número Yape 999 888 777 copiado");
  } catch {
    showToast("Yape oficial: 999 888 777");
  }
});

// Formato automático de campos numéricos
inputDni.addEventListener("input", () => {
  inputDni.value = inputDni.value.replace(/\D/g, "").slice(0, 8);
  hideFormError();
});

inputPhone.addEventListener("input", () => {
  const digits = inputPhone.value.replace(/\D/g, "").slice(0, 9);
  inputPhone.value = digits.replace(/(\d{3})(\d{3})(\d{0,3})/, (_, a, b, c) =>
    c ? `${a} ${b} ${c}` : b ? `${a} ${b}` : a
  );
  hideFormError();
});

inputCardNumber.addEventListener("input", () => {
  const digits = inputCardNumber.value.replace(/\D/g, "").slice(0, 16);
  inputCardNumber.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
  hideFormError();
});

inputCardExpiry.addEventListener("input", () => {
  const digits = inputCardExpiry.value.replace(/\D/g, "").slice(0, 4);
  inputCardExpiry.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
  hideFormError();
});

inputCardCvv.addEventListener("input", () => {
  inputCardCvv.value = inputCardCvv.value.replace(/\D/g, "").slice(0, 4);
  hideFormError();
});

inputName.addEventListener("input", hideFormError);

function showFormError(message, focusTarget) {
  formErrorMsg.textContent = message;
  formErrorMsg.hidden = false;
  if (focusTarget) {
    focusTarget.focus();
  }
}

function hideFormError() {
  formErrorMsg.hidden = true;
  formErrorMsg.textContent = "";
}

function validateCheckoutForm() {
  const name = inputName.value.trim();
  const dni = inputDni.value.replace(/\D/g, "");
  const phone = inputPhone.value.replace(/\D/g, "");

  if (name.length < 3) {
    showFormError("Ingresa tu nombre completo para emitir tu pase QR.", inputName);
    return null;
  }

  if (dni.length !== 8) {
    showFormError("El DNI debe tener exactamente 8 dígitos (+18 obligatorio).", inputDni);
    return null;
  }

  if (!/^9\d{8}$/.test(phone)) {
    showFormError("Ingresa un número de WhatsApp válido de Perú (9 dígitos, empieza con 9).", inputPhone);
    return null;
  }

  if (state.paymentMethod === "card") {
    const cardDigits = inputCardNumber.value.replace(/\D/g, "");
    const expiry = inputCardExpiry.value.trim();
    const cvv = inputCardCvv.value.replace(/\D/g, "");

    if (cardDigits.length < 15) {
      showFormError("Ingresa un número de tarjeta válido (16 dígitos).", inputCardNumber);
      return null;
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
      showFormError("Ingresa un vencimiento válido en formato MM/AA (ej. 08/28).", inputCardExpiry);
      return null;
    }
    if (cvv.length < 3) {
      showFormError("Ingresa el código CVV (3 o 4 dígitos).", inputCardCvv);
      return null;
    }
  }

  return {
    name,
    dni,
    phone,
    yapeRef: inputYapeCode.value.trim(),
  };
}

function handleConfirmCheckout() {
  const validated = validateCheckoutForm();
  if (!validated) return;

  const tier = getSelectedTier();
  const total = getTotalAmount();

  // Simular validación breve de pasarela para feedback realista
  confirmCheckoutBtns.forEach((btn) => {
    btn.disabled = true;
  });
  syncConfirmLabels.forEach((el) => {
    el.textContent = "Validando pago...";
  });

  setTimeout(() => {
    const newPass = {
      code: generateTicketCode(),
      attendee: validated.name,
      dni: validated.dni,
      phone: validated.phone,
      tierName: tier.name,
      quantity: state.quantity,
      total,
      paymentMethod: state.paymentMethod === "yape" ? "Yape" : "Tarjeta",
      yapeRef: validated.yapeRef || null,
      createdAt: new Date().toLocaleString("es-PE", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    savedPasses = [newPass, ...savedPasses].slice(0, 20);
    persistSavedPasses();
    renderSavedPassesBadge();

    confirmCheckoutBtns.forEach((btn) => {
      btn.disabled = false;
    });
    renderOrderState();
    openPassModal(newPass);
  }, 650);
}

confirmCheckoutBtns.forEach((btn) => {
  btn.addEventListener("click", handleConfirmCheckout);
});

/* --------------------------------------------------------------------------
   7. Modal de Pase QR Digital, descarga PNG y Mis Pases guardados
   -------------------------------------------------------------------------- */

function getPassQrPayload(pass) {
  return `CAOS-SUPERNOVA-2027|${pass.code}|${pass.attendee}|DNI:${pass.dni}|${pass.tierName}x${pass.quantity}|S/${pass.total.toFixed(2)}`;
}

function openPassModal(pass) {
  state.currentPass = pass;

  passQrContainer.innerHTML = buildQrSvg(getPassQrPayload(pass));
  passCodeEl.textContent = pass.code;
  passAttendeeEl.textContent = pass.attendee;
  passDniEl.textContent = pass.dni;
  passTierEl.textContent = `${pass.tierName} × ${pass.quantity}`;
  passTotalEl.textContent = `${formatSoles(pass.total)} (${pass.paymentMethod})`;

  const waPassText = encodeURIComponent(
    `Hola Caos Disco, aquí está mi pase confirmado para CAOS - SUPERNOVA 2027:\n• Código: ${pass.code}\n• Nombre: ${pass.attendee}\n• DNI: ${pass.dni}\n• Entrada: ${pass.tierName} × ${pass.quantity}\n• Total: ${formatSoles(pass.total)} (${pass.paymentMethod})`
  );
  passWaLink.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${waPassText}`;

  if (typeof successDialog.showModal === "function") {
    successDialog.showModal();
  }
}

closeSuccessBtn.addEventListener("click", () => {
  successDialog.close();
});

downloadPassBtn.addEventListener("click", () => {
  if (!state.currentPass) return;
  downloadPassAsPng(state.currentPass);
});

function downloadPassAsPng(pass) {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 1040;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Fondo obsidiana Caos Disco
  ctx.fillStyle = "#0E0E11";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Marco superior coral
  ctx.strokeStyle = "#FF8C94";
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);

  // Encabezado del evento
  ctx.fillStyle = "#FF8C94";
  ctx.font = "bold 24px monospace";
  ctx.textAlign = "center";
  ctx.fillText("EDICIÓN AÑO NUEVO · VILLA EL SALVADOR", canvas.width / 2, 92);

  ctx.fillStyle = "#FBF8FC";
  ctx.font = "bold 46px sans-serif";
  ctx.fillText("CAOS - SUPERNOVA 2027", canvas.width / 2, 152);

  ctx.fillStyle = "#ACAAAE";
  ctx.font = "24px sans-serif";
  ctx.fillText("Jue 31 Dic · 11:00 PM · Av. Juan Velasco y Ruta C", canvas.width / 2, 196);

  // Caja blanca para QR
  const qrSize = 360;
  const qrX = (canvas.width - qrSize) / 2;
  const qrY = 240;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(qrX - 18, qrY - 18, qrSize + 36, qrSize + 36);

  const svgMarkup = buildQrSvg(getPassQrPayload(pass));
  const svgBlob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
  const svgUrl = URL.createObjectURL(svgBlob);
  const img = new Image();

  img.onload = () => {
    ctx.drawImage(img, qrX, qrY, qrSize, qrSize);
    URL.revokeObjectURL(svgUrl);

    // Código del pase
    ctx.fillStyle = "#FF8C94";
    ctx.font = "bold 36px monospace";
    ctx.textAlign = "center";
    ctx.fillText(pass.code, canvas.width / 2, 672);

    // Línea divisoria
    ctx.strokeStyle = "#48474B";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(72, 710);
    ctx.lineTo(canvas.width - 72, 710);
    ctx.stroke();

    // Datos del titular
    const rows = [
      ["Titular:", pass.attendee],
      ["DNI (+18):", pass.dni],
      ["Entrada:", `${pass.tierName} × ${pass.quantity}`],
      ["Total pagado:", `${formatSoles(pass.total)} (${pass.paymentMethod})`],
    ];

    let y = 766;
    rows.forEach(([label, val]) => {
      ctx.textAlign = "left";
      ctx.fillStyle = "#ACAAAE";
      ctx.font = "24px sans-serif";
      ctx.fillText(label, 76, y);

      ctx.textAlign = "right";
      ctx.fillStyle = "#FBF8FC";
      ctx.font = "bold 25px sans-serif";
      ctx.fillText(val, canvas.width - 76, y);
      y += 48;
    });

    ctx.textAlign = "center";
    ctx.fillStyle = "#3DE273";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("PASE DIGITAL VALIDADO · PRESENTAR CON DNI FÍSICO", canvas.width / 2, 982);

    const link = document.createElement("a");
    link.download = `Pase-${pass.code}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast(`Descargando Pase-${pass.code}.png`);
  };

  img.src = svgUrl;
}

function renderSavedPassesBadge() {
  const count = savedPasses.length;
  myPassesBtns.forEach((btn) => {
    btn.classList.toggle("hidden", count === 0);
  });
  myPassesBadgeTexts.forEach((span) => {
    span.textContent = `Mis pases (${count})`;
  });
}

function renderMyPassesList() {
  myPassesList.innerHTML = "";

  if (savedPasses.length === 0) {
    const empty = document.createElement("li");
    empty.className = "rounded-lg bg-surface-container p-gutter-md border border-outline-variant text-center text-body-md text-on-surface-variant";
    empty.textContent = "Aún no tienes pases generados en este dispositivo.";
    myPassesList.appendChild(empty);
    clearPassesBtn.hidden = true;
    return;
  }

  clearPassesBtn.hidden = false;

  savedPasses.forEach((pass) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className =
      "w-full text-left rounded-lg bg-surface-container p-gutter-md border border-outline-variant hover:border-primary transition-colors flex items-center justify-between gap-gutter-sm";

    const info = document.createElement("div");
    const codeP = document.createElement("p");
    codeP.className = "font-mono text-mono-md text-primary tabular-nums";
    codeP.textContent = pass.code;

    const tierP = document.createElement("p");
    tierP.className = "font-title text-body-lg text-on-surface";
    tierP.textContent = `${pass.tierName} × ${pass.quantity}`;

    const metaP = document.createElement("p");
    metaP.className = "font-body text-label-sm text-on-surface-variant";
    metaP.textContent = `${pass.attendee} · DNI ${pass.dni}`;

    info.append(codeP, tierP, metaP);

    const icon = document.createElement("span");
    icon.className = "material-symbols-outlined text-yape text-title-lg shrink-0";
    icon.textContent = "qr_code_2";

    btn.append(info, icon);
    btn.addEventListener("click", () => {
      myPassesDialog.close();
      openPassModal(pass);
    });

    li.appendChild(btn);
    myPassesList.appendChild(li);
  });
}

myPassesBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    renderMyPassesList();
    if (typeof myPassesDialog.showModal === "function") {
      myPassesDialog.showModal();
    }
  });
});

[closeMyPassesBtn, closeMyPassesFooterBtn].forEach((btn) => {
  btn.addEventListener("click", () => myPassesDialog.close());
});

clearPassesBtn.addEventListener("click", () => {
  savedPasses = [];
  persistSavedPasses();
  renderSavedPassesBadge();
  renderMyPassesList();
  showToast("Historial de pases limpiado");
});

/* --------------------------------------------------------------------------
   8. Inicialización
   -------------------------------------------------------------------------- */

initCountdown();
renderOrderState();
renderSavedPassesBadge();
switchPaymentTab("yape");

const initialHash = window.location.hash.replace("#", "");
if (views[initialHash]) {
  navigateTo(initialHash, { pushHash: false });
} else {
  navigateTo("landing", { pushHash: false });
}
