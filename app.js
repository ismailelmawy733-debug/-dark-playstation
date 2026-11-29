// =====================================
// DARK CAFE - النظام الرئيسي
// =====================================

const STORAGE_KEY = "darkCafeData";

let saved = null;

try {
  saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
} catch (error) {
  saved = null;
}

let devices = saved?.devices || [
  { id: 1, name: "Device 01", singlePrice: 50, doublePrice: 70 },
  { id: 2, name: "Device 02", singlePrice: 30, doublePrice: 50 },
  { id: 3, name: "Device 03", singlePrice: 30, doublePrice: 50 }
];

let sessions = saved?.sessions || [];
let withdrawals = saved?.withdrawals || [];

let drinks = saved?.drinks || [
  { name: "قهوه", price: 20 },
  { name: "نسكافيه كوفى ميكس", price: 20 },
  { name: "شاى", price: 15 }
];

let drinkSales = saved?.drinkSales || [];

// =====================================
// حفظ البيانات
// =====================================

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    devices,
    sessions,
    withdrawals,
    drinks,
    drinkSales
  }));
}

// =====================================
// أدوات مساعدة
// =====================================

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function getTodayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  return { start: start.getTime(), end: end.getTime() };
}

function getActiveSession(deviceId) {
  return sessions.find(s =>
    s.deviceId === deviceId && !s.finishedAt
  );
}

function getRoomDrinkTotal(sessionId) {
  return drinkSales
    .filter(s => s.sessionId === sessionId)
    .reduce((sum, s) => sum + Number(s.total), 0);
}

// =====================================
// الأجهزة
// =====================================

function addNewDevice() {
  const name = document.getElementById("deviceName").value.trim();
  const single = Number(document.getElementById("singlePrice").value);
  const double = Number(document.getElementById("doublePrice").value);

  if (!name || single <= 0 || double <= 0) {
    alert("أدخل اسم الجهاز وأسعار صحيحة");
    return;
  }

  devices.push({
    id: Date.now(),
    name,
    singlePrice: single,
    doublePrice: double
  });

  document.getElementById("deviceName").value = "";
  document.getElementById("singlePrice").value = "";
  document.getElementById("doublePrice").value = "";

  saveData();
  render();
}
function editRoomPrices(deviceId) {
  const device = devices.find(d => d.id === deviceId);
  if (!device) return;

  const single = prompt("سعر الفردي الجديد:", device.singlePrice);
  if (single === null) return;

  const double = prompt("سعر الزوجي الجديد:", device.doublePrice);
  if (double === null) return;

  const singlePrice = Number(single);
  const doublePrice = Number(double);

  if (
    !Number.isFinite(singlePrice) || singlePrice <= 0 ||
    !Number.isFinite(doublePrice) || doublePrice <= 0
  ) {
    alert("من فضلك أدخل أسعار صحيحة أكبر من صفر");
    return;
  }

  device.singlePrice = singlePrice;
  device.doublePrice = doublePrice;

  saveData();
  render();

  alert("تم تعديل أسعار الروم بنجاح");
}
function startSession(deviceId, type = "single") {
  if (getActiveSession(deviceId)) {
    alert("الجهاز عليه جلسة شغالة بالفعل");
    return;
  }

  const device = devices.find(d => d.id === deviceId);
  if (!device) return;

  const now = Date.now();

  sessions.push({
    id: Date.now(),
    deviceId,
    startedAt: now,
    finishedAt: null,
    periods: [{
      type,
      rate: type === "single"
        ? device.singlePrice
        : device.doublePrice,
      startedAt: now,
      endedAt: null
    }]
  });

  saveData();
  render();
}

function switchMode(sessionId, type) {
  const session = sessions.find(s => s.id === sessionId);
  if (!session || session.finishedAt) return;

  const device = devices.find(d => d.id === session.deviceId);
  if (!device) return;

  const current = session.periods[session.periods.length - 1];

  if (current.type === type) return;

  const now = Date.now();
  current.endedAt = now;

  session.periods.push({
    type,
    rate: type === "single"
      ? device.singlePrice
      : device.doublePrice,
    startedAt: now,
    endedAt: null
  });

  saveData();
  render();
}

// =====================================
// حساب الجلسات
// =====================================

function calculateSessionGame(session) {
  const device = devices.find(d => d.id === session.deviceId);
  if (!device) return 0;

  return session.periods.reduce((total, period) => {
    const end = period.endedAt || session.finishedAt || Date.now();

    const hours = Math.max(
      0,
      end - period.startedAt
    ) / 3600000;

    const rate = period.rate !== undefined
      ? Number(period.rate)
      : period.type === "single"
        ? device.singlePrice
        : device.doublePrice;

    return total + hours * rate;
  }, 0);
}

function calculateSession(session) {
  return calculateSessionGame(session) +
    getRoomDrinkTotal(session.id);
}

function finishSession(sessionId) {
  const session = sessions.find(s => s.id === sessionId);
  if (!session || session.finishedAt) return;

  const current = session.periods[session.periods.length - 1];
  const now = Date.now();

  if (!current.endedAt) {
    current.endedAt = now;
  }

  session.finishedAt = now;

  const total = calculateSession(session);
session.finalTotal = total;
  saveData();
  render();

  alert(
    "حساب الروم النهائي: " +
    total.toFixed(2) +
    " ج.م\n(اللعب + المشروبات)"
  );
}

// =====================================
// المشروبات - إدارة القائمة
// =====================================

function addNewDrink() {
  const name = document.getElementById("newDrinkName").value.trim();
  const price = Number(document.getElementById("newDrinkPrice").value);

  if (!name || price <= 0) {
    alert("اكتب اسم المشروب وسعر صحيح");
    return;
  }

  drinks.push({ name, price });

  document.getElementById("newDrinkName").value = "";
  document.getElementById("newDrinkPrice").value = "";

  saveData();
  render();
}

function editDrink(index) {
  const drink = drinks[index];
  if (!drink) return;

  const newName = prompt("اسم المشروب:", drink.name);
  if (newName === null || !newName.trim()) return;

  const newPrice = prompt("السعر الجديد:", drink.price);
  if (newPrice === null) return;

  const price = Number(newPrice);

  if (price <= 0 || !Number.isFinite(price)) {
    alert("السعر غير صحيح");
    return;
  }

  drink.name = newName.trim();
  drink.price = price;

  saveData();
  render();
}

function deleteDrink(index) {
  if (!drinks[index]) return;

  if (!confirm("هل تريد حذف هذا المشروب من القائمة؟")) return;

  drinks.splice(index, 1);

  saveData();
  render();
}

// =====================================
// طلب مشروب داخل الروم
// =====================================

function addRoomDrink(deviceId) {
  const device = devices.find(d => d.id === deviceId);
  if (!device) return;

  if (drinks.length === 0) {
    alert("أضف مشروبات للقائمة أولاً");
    return;
  }

  const menu = drinks.map((drink, index) =>
    `${index + 1}- ${drink.name} (${drink.price} ج.م)`
  ).join("\n");

  const choice = prompt(
    "مشروبات " + device.name + ":\n" +
    menu +
    "\n\nاكتب رقم المشروب:"
  );

  if (choice === null) return;

  const index = Number(choice) - 1;
  const drink = drinks[index];

  if (!drink) {
    alert("اختيار غير صحيح");
    return;
  }

  const quantityText = prompt("الكمية:", "1");
  if (quantityText === null) return;

  const quantity = Number(quantityText);

  if (!Number.isInteger(quantity) || quantity < 1) {
    alert("الكمية غير صحيحة");
    return;
  }

  const activeSession = getActiveSession(deviceId);

  drinkSales.push({
    id: Date.now(),
    type: "room",
    deviceId,
    deviceName: device.name,
    sessionId: activeSession ? activeSession.id : null,
    name: drink.name,
    quantity,
    unitPrice: Number(drink.price),
    total: Number(drink.price) * quantity,
    date: new Date().toISOString()
  });

  saveData();
  render();

  alert(
    "تم تسجيل " + drink.name +
    " على " + device.name +
    "\nالإجمالي: " +
    (drink.price * quantity).toFixed(2) + " ج.م"
  );
}

// =====================================
// طلب مشروب في الصالة
// =====================================

function sellLoungeDrink() {
  const select = document.getElementById("loungeDrinkSelect");
  const quantityInput = document.getElementById("loungeDrinkQuantity");

  const index = Number(select.value);
  const quantity = Number(quantityInput.value);

  if (select.value === "" || !drinks[index]) {
    alert("اختار المشروب");
    return;
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    alert("أدخل كمية صحيحة");
    return;
  }

  const drink = drinks[index];

  drinkSales.push({
    id: Date.now(),
    type: "lounge",
    deviceId: null,
    sessionId: null,
    name: drink.name,
    quantity,
    unitPrice: Number(drink.price),
    total: Number(drink.price) * quantity,
    date: new Date().toISOString()
  });

  quantityInput.value = 1;

  saveData();
  render();

  alert("تم تسجيل طلب الصالة");
}

// =====================================
// المسحوبات
// =====================================

function addWithdrawal(amount, reason) {
  withdrawals.push({
    id: Date.now(),
    amount: Number(amount),
    reason,
    date: new Date().toISOString()
  });

  saveData();
}

function saveWithdrawal() {
  const amount = Number(document.getElementById("withdrawAmount").value);
  const reason = document.getElementById("withdrawReason").value.trim();

  if (amount <= 0) {
    alert("أدخل مبلغ صحيح");
    return;
  }

  addWithdrawal(amount, reason);

  document.getElementById("withdrawAmount").value = "";
  document.getElementById("withdrawReason").value = "";

  render();

  alert("تم تسجيل المسحوب");
}

// =====================================
// حساب إيراد اللعب في فترة
// =====================================

function getGameRevenueInRange(start, end, type) {
  let total = 0;

  sessions.forEach(session => {
    if (!session.finishedAt) return;

    const device = devices.find(d => d.id === session.deviceId);
    if (!device) return;

    session.periods.forEach(period => {
      if (type && period.type !== type) return;

      const periodStart = period.startedAt;
      const periodEnd = period.endedAt || session.finishedAt;

      const overlapStart = Math.max(periodStart, start);
      const overlapEnd = Math.min(periodEnd, end);

      if (overlapEnd <= overlapStart) return;

      const hours = (overlapEnd - overlapStart) / 3600000;

      const rate = period.rate !== undefined
        ? Number(period.rate)
        : period.type === "single"
          ? device.singlePrice
          : device.doublePrice;

      total += hours * rate;
    });
  });

  return total;
}

function getDrinkRevenueInRange(start, end, type) {
  return drinkSales
    .filter(sale => {
      const time = new Date(sale.date).getTime();

      return time >= start &&
        time < end &&
        (!type || sale.type === type);
    })
    .reduce((sum, sale) => sum + Number(sale.total), 0);
}

function getWithdrawalRevenueInRange(start, end) {
  return withdrawals
    .filter(item => {
      const time = new Date(item.date).getTime();
      return time >= start && time < end;
    })
    .reduce((sum, item) => sum + Number(item.amount), 0);
}

// =====================================
// التقرير اليومي
// =====================================

function renderReports() {
  const range = getTodayRange();

  const single = getGameRevenueInRange(
    range.start, range.end, "single"
  );

  const double = getGameRevenueInRange(
    range.start, range.end, "double"
  );

  const roomDrinks = getDrinkRevenueInRange(
    range.start, range.end, "room"
  );

  const lounge = getDrinkRevenueInRange(
    range.start, range.end, "lounge"
  );

  const drinksTotal = roomDrinks + lounge;
  const total = single + double + drinksTotal;

  const withdrawn = getWithdrawalRevenueInRange(
    range.start, range.end
  );

  const net = total - withdrawn;

  const values = {
    singleRevenue: "إيراد الفردي: " + single.toFixed(2) + " ج.م",
    doubleRevenue: "إيراد الزوجي: " + double.toFixed(2) + " ج.م",
    roomDrinkRevenue: "مشروبات الرومات: " + roomDrinks.toFixed(2) + " ج.م",
    loungeRevenue: "مشروبات الصالة: " + lounge.toFixed(2) + " ج.م",
    drinkRevenue: "إجمالي المشروبات: " + drinksTotal.toFixed(2) + " ج.م",
    totalRevenue: "إجمالي الإيرادات: " + total.toFixed(2) + " ج.م",
    reportWithdrawals: "المسحوبات: " + withdrawn.toFixed(2) + " ج.م",
    netRevenue: "صافي المتبقي: " + net.toFixed(2) + " ج.م"
  };

  Object.entries(values).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  });

  const withdrawalElement = document.getElementById("withdrawTotal");
  if (withdrawalElement) {
    withdrawalElement.textContent =
      "إجمالي المسحوبات اليوم: " + withdrawn.toFixed(2) + " جنيه";
  }
}

// =====================================
// التقرير الشهري
// =====================================

function renderMonthlyReport() {
  const input = document.getElementById("reportMonth");

  const selected = input && input.value
    ? input.value
    : new Date().toISOString().slice(0, 7);

  const parts = selected.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;

  const start = new Date(year, month, 1).getTime();
  const end = new Date(year, month + 1, 1).getTime();

  const single = getGameRevenueInRange(start, end, "single");
  const double = getGameRevenueInRange(start, end, "double");

  const roomDrinks = getDrinkRevenueInRange(start, end, "room");
  const lounge = getDrinkRevenueInRange(start, end, "lounge");

  const drinksTotal = roomDrinks + lounge;
  const total = single + double + drinksTotal;

  const withdrawn = getWithdrawalRevenueInRange(start, end);
  const net = total - withdrawn;

  const sessionsCount = sessions.filter(s =>
    s.finishedAt >= start && s.finishedAt < end
  ).length;

  const salesCount = drinkSales.filter(s => {
    const time = new Date(s.date).getTime();
    return time >= start && time < end;
  }).length;

  const container = document.getElementById("monthlyReport");
  if (!container) return;

  container.innerHTML = `
    <div class="device">
      <h3>تقرير شهر ${String(month + 1).padStart(2, "0")} / ${year}</h3>
      <p>إيراد الفردي: ${single.toFixed(2)} ج.م</p>
      <p>إيراد الزوجي: ${double.toFixed(2)} ج.م</p>
      <p>مشروبات الرومات: ${roomDrinks.toFixed(2)} ج.م</p>
      <p>مشروبات الصالة: ${lounge.toFixed(2)} ج.م</p>
      <p>إجمالي المشروبات: ${drinksTotal.toFixed(2)} ج.م</p>
      <p>إجمالي الإيرادات: ${total.toFixed(2)} ج.م</p>
      <p>المسحوبات: ${withdrawn.toFixed(2)} ج.م</p>
      <h3 class="price">صافي المتبقي: ${net.toFixed(2)} ج.م</h3>
      <p>عدد الجلسات: ${sessionsCount}</p>
      <p>عدد طلبات المشروبات: ${salesCount}</p>
    </div>
  `;
}

// =====================================
// عرض الأجهزة
// =====================================
// الطلبات السريعة
// الطلبات السريعة
let quickSelectedRoomId = null;

function renderQuickOrders() {
  const drinkList = document.getElementById("quickDrinkList");
  const oldSelect = document.getElementById("quickRoomSelect");

  if (!drinkList) return;

  let roomButtons = document.getElementById("quickRoomButtons");

  if (!roomButtons && oldSelect) {
    roomButtons = document.createElement("div");
    roomButtons.id = "quickRoomButtons";
    roomButtons.className = "quick-room-buttons";
    oldSelect.replaceWith(roomButtons);
  }

  if (!roomButtons) return;

  if (!devices.some(d => d.id === quickSelectedRoomId)) {
    quickSelectedRoomId = null;
  }

  roomButtons.innerHTML = devices.map(device => `
    <button
      class="quick-room-button ${quickSelectedRoomId === device.id ? "active" : ""}"
      onclick="selectQuickRoom(${device.id})">
      ${escapeHTML(device.name)}
    </button>
  `).join("");

  if (quickSelectedRoomId === null) {
    drinkList.innerHTML = "<p>اختار الروم الأول</p>";
    return;
  }

  const session = getActiveSession(quickSelectedRoomId);

  if (!session) {
    drinkList.innerHTML = "<p>ابدأ جلسة الروم الأول</p>";
    return;
  }

  if (!drinks.length) {
    drinkList.innerHTML = "<p>مفيش مشروبات مضافة</p>";
    return;
  }

  drinkList.innerHTML = drinks.map((drink, index) => {
    const quantity = drinkSales
      .filter(s =>
        s.type === "room" &&
        s.deviceId === quickSelectedRoomId &&
        s.sessionId === session.id &&
        s.name === drink.name
      )
      .reduce((sum, s) => sum + Number(s.quantity || 1), 0);

    return `
      <div class="quick-drink-item">
        <div>
          <strong>${escapeHTML(drink.name)}</strong>
          <small>${Number(drink.price).toFixed(2)} ج.م</small>
          <small>الكمية: ${quantity}</small>
        </div>
        <div class="quick-drink-actions">
          <button class="minus-button" onclick="removeQuickRoomDrink(${quickSelectedRoomId}, ${index})">−</button>
          <button onclick="addQuickRoomDrink(${quickSelectedRoomId}, ${index})">＋</button>
        </div>
      </div>
    `;
  }).join("");
}

function selectQuickRoom(deviceId) {
  quickSelectedRoomId = deviceId;
  renderQuickOrders();
}

function addQuickRoomDrink(deviceId, drinkIndex) {
  const device = devices.find(d => d.id === deviceId);
  const drink = drinks[drinkIndex];
  const session = getActiveSession(deviceId);

  if (!device || !drink) return;

  if (!session) {
    alert("ابدأ جلسة الروم الأول");
    return;
  }

  drinkSales.push({
    id: Date.now(),
    type: "room",
    deviceId,
    deviceName: device.name,
    sessionId: session.id,
    name: drink.name,
    quantity: 1,
    unitPrice: Number(drink.price),
    total: Number(drink.price),
    date: new Date().toISOString()
  });

  saveData();
  render();
}

function removeQuickRoomDrink(deviceId, drinkIndex) {
  const drink = drinks[drinkIndex];
  const session = getActiveSession(deviceId);

  if (!drink || !session) return;

  const saleIndex = drinkSales.findLastIndex(s =>
    s.type === "room" &&
    s.deviceId === deviceId &&
    s.sessionId === session.id &&
    s.name === drink.name
  );

  if (saleIndex === -1) return;

  const sale = drinkSales[saleIndex];

  if (Number(sale.quantity || 1) > 1) {
    sale.quantity--;
    sale.total = sale.quantity * Number(sale.unitPrice);
  } else {
    drinkSales.splice(saleIndex, 1);
  }

  saveData();
  render();
}
function renderDevices() {
  const container = document.getElementById("devices");
  if (!container) return;

  container.innerHTML = devices.map(device => {
    const session = getActiveSession(device.id);

    if (!session) {
      const lastSession = sessions
  .filter(s => s.deviceId === device.id && s.finishedAt && s.finalTotal !== undefined)
  .sort((a, b) => new Date(b.finishedAt) - new Date(a.finishedAt))[0];
      return `
        <div class="device device-available">
          <div class="device-top">
            <div>
              <small>PLAYSTATION ROOM</small>
              <h3>${escapeHTML(device.name)}</h3>
            </div>
            <span class="device-status available">● متاح</span>
          </div>

          <div class="device-prices">
            <div>
              <small>سعر الفردي</small>
              <strong>${device.singlePrice} ج.م</strong>
            </div>
            <div>
              <small>سعر الزوجي</small>
              <strong>${device.doublePrice} ج.م</strong>
            </div>
          </div>
${lastSession ? `
  <div class="device-final-total">
    <strong>آخر حساب للجلسة</strong>
    <h3>${Number(lastSession.finalTotal).toFixed(2)} ج.م</h3>
  </div>
` : ""}
          <div class="device-actions">
            <button onclick="startSession(${device.id}, 'single')">بدء فردي</button>
            <button onclick="startSession(${device.id}, 'double')">بدء زوجي</button>
            <button onclick="addRoomDrink(${device.id})">＋ مشروب</button>
            <button onclick="editRoomPrices(${device.id})">تعديل الأسعار</button>
          </div>
        </div>
      `;
    }

    const current = session.periods[session.periods.length - 1];

    const elapsed = Math.floor(
      (Date.now() - current.startedAt) / 1000
    );

    const time = [
      Math.floor(elapsed / 3600),
      Math.floor((elapsed % 3600) / 60),
      elapsed % 60
    ].map(n => String(n).padStart(2, "0")).join(":");

    const gameTotal = calculateSessionGame(session);
    const drinkTotal = getRoomDrinkTotal(session.id);
    const total = gameTotal + drinkTotal;

    const drinkDetails = drinkSales
      .filter(sale => sale.sessionId === session.id)
      .map(sale =>
        `<p>${escapeHTML(sale.name)} × ${sale.quantity} = ${Number(sale.total).toFixed(2)} جنيه</p>`
      ).join("");

    return `
      <div class="device device-busy">
        <div class="device-top">
          <div>
            <small>PLAYSTATION ROOM</small>
            <h3>${escapeHTML(device.name)}</h3>
          </div>
          <span class="device-status busy">● مشغول</span>
        </div>

        <div class="device-timer">
          <small>مدة الجلسة</small>
          <strong>${time}</strong>
        </div>

        <div class="device-info">
          <p>النوع الحالي</p>
          <strong>${current.type === "single" ? "فردي" : "زوجي"}</strong>
        </div>

        <div class="device-info">
          <p>حساب اللعب</p>
          <strong>${gameTotal.toFixed(2)} ج.م</strong>
        </div>

        <div class="device-info">
          <p>المشروبات</p>
          <strong>${drinkTotal.toFixed(2)} ج.م</strong>
        </div>

        <div class="device-drinks">
          ${drinkDetails || "<p>لا توجد مشروبات مضافة</p>"}
        </div>

        <div class="device-total">
          <small>إجمالي الفاتورة</small>
          <strong>${total.toFixed(2)} ج.م</strong>
        </div>

        <div class="device-actions">
          <button onclick="switchMode(${session.id}, '${current.type === "single" ? "double" : "single"}')">
            تحويل إلى ${current.type === "single" ? "زوجي" : "فردي"}
          </button>
          <button onclick="addRoomDrink(${device.id})">＋ مشروب</button>
          <button onclick="finishSession(${session.id})">إنهاء الجلسة</button>
        </div>
      </div>
    `;
  }).join("");
}

// =====================================
// عرض المشروبات والإدارة
// =====================================

function renderDrinkManagement() {
  const container = document.getElementById("drinkManagement");

  if (container) {
    container.innerHTML = drinks.map((drink, index) => `
      <div class="device">
        <p>${escapeHTML(drink.name)} — ${Number(drink.price).toFixed(2)} ج.م</p>
        <button onclick="editDrink(${index})">تعديل الاسم والسعر</button>
        <button onclick="deleteDrink(${index})">حذف</button>
      </div>
    `).join("");
  }

  const select = document.getElementById("loungeDrinkSelect");

  if (select) {
    const oldValue = select.value;

    select.innerHTML =
      '<option value="">اختار المشروب</option>' +
      drinks.map((drink, index) =>
        `<option value="${index}">${escapeHTML(drink.name)} - ${Number(drink.price).toFixed(2)} ج.م</option>`
      ).join("");

    if (oldValue !== "" && drinks[Number(oldValue)]) {
      select.value = oldValue;
    }
  }
}

// =====================================
// سجل طلبات الصالة
// =====================================

function renderLoungeSales() {
  const container = document.getElementById("loungeSales");
  if (!container) return;

  const today = getTodayRange();

  const sales = drinkSales.filter(sale => {
    const time = new Date(sale.date).getTime();

    return sale.type === "lounge" &&
      time >= today.start &&
      time < today.end;
  });

  if (!sales.length) {
    container.innerHTML = "<p>لا توجد طلبات صالة اليوم</p>";
    return;
  }

  container.innerHTML = sales.slice().reverse().map(sale => `
    <div class="device">
      <p>${escapeHTML(sale.name)}</p>
      <p>الكمية: ${sale.quantity}</p>
      <p>الإجمالي: ${Number(sale.total).toFixed(2)} ج.م</p>
      <p>الوقت: ${new Date(sale.date).toLocaleTimeString("ar-EG")}</p>
    </div>
  `).join("");
}

// =====================================
// سجل الجلسات
// =====================================

function renderHistory() {
  const container = document.getElementById("sessionHistory");
  if (!container) return;

  const completed = sessions
    .filter(session => session.finishedAt)
    .slice()
    .reverse();

  if (!completed.length) {
    container.innerHTML = "<p>لا توجد جلسات سابقة حتى الآن</p>";
    return;
  }

  container.innerHTML = completed.map(session => {
    const device = devices.find(d => d.id === session.deviceId);
    const name = device ? device.name : "جهاز محذوف";

    const gameTotal = calculateSessionGame(session);
    const drinkTotal = getRoomDrinkTotal(session.id);

    return `
      <div class="device">
        <h3>${escapeHTML(name)}</h3>
        <p>تاريخ الجلسة: ${new Date(session.startedAt).toLocaleString("ar-EG")}</p>
        <p>حساب اللعب: ${gameTotal.toFixed(2)} ج.م</p>
        <p>المشروبات: ${drinkTotal.toFixed(2)} ج.م</p>
        <p class="price">الإجمالي: ${(gameTotal + drinkTotal).toFixed(2)} ج.م</p>
      </div>
    `;
  }).join("");
}

// =====================================
// تشغيل وتحديث النظام
// =====================================
function renderDashboardActivity() {
  const container = document.getElementById("dashboardActivity");
  if (!container) return;

  const activities = [
    ...drinkSales.map(sale => ({
      date: new Date(sale.date).getTime(),
      text: `طلب ${sale.name} × ${sale.quantity} - ${sale.total.toFixed(2)} ج.م`
    })),

    ...sessions.filter(s => s.finishedAt).map(session => {
      const device = devices.find(d => d.id === session.deviceId);

      return {
        date: session.finishedAt,
        text: `انتهاء جلسة ${device ? device.name : "جهاز"}`
      };
    })
  ].sort((a, b) => b.date - a.date).slice(0, 5);

  container.innerHTML = activities.length
    ? activities.map(item => `
        <div class="report-item">
          <p>${escapeHTML(item.text)}</p>
          <small>${new Date(item.date).toLocaleString("ar-EG")}</small>
        </div>
      `).join("")
    : "<p>لا توجد نشاطات حتى الآن</p>";
}
function render() {
  renderDevices();
  renderQuickOrders();
  renderDrinkManagement();
  renderLoungeSales();
  renderHistory();
  renderReports();
renderDashboardActivity();
  document.getElementById("dashDevices").textContent = devices.length;

  document.getElementById("dashSessions").textContent =
    sessions.filter(s => !s.finishedAt).length;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayRevenue = sessions
    .filter(s => s.finishedAt && s.finishedAt >= today.getTime())
    .reduce((sum, s) =>
      sum + calculateSessionGame(s) + getRoomDrinkTotal(s.id), 0
    );

  document.getElementById("dashRevenue").textContent =
    todayRevenue.toFixed(2) + " ج.م";
}

saveData();
render();

setInterval(render, 1000);
saveData();
render();

setInterval(render, 1000);