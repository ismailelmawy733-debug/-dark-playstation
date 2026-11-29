
const STORAGE_KEY = "darkCafeData";

const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");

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

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    devices, sessions, withdrawals, drinks
  }));
}

function addDevice(name, singlePrice, doublePrice) {
  devices.push({
    id: Date.now(),
    name,
    singlePrice: Number(singlePrice),
    doublePrice: Number(doublePrice)
  });
  saveData();
  render();
}

function getActiveSession(deviceId) {
  return sessions.find(s => s.deviceId === deviceId && !s.finishedAt);
}

function startSession(deviceId, type = "single") {
  if (getActiveSession(deviceId)) {
    alert("الجهاز عليه جلسة شغالة بالفعل");
    return;
  }

  const now = Date.now();

  sessions.push({
    id: Date.now(),
    deviceId,
    startedAt: now,
    finishedAt: null,
    periods: [{
      type,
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

  const current = session.periods[session.periods.length - 1];
  if (current.type === type) return;

  const now = Date.now();
  current.endedAt = now;

  session.periods.push({
    type,
    startedAt: now,
    endedAt: null
  });

  saveData();
  render();
}

function calculateSession(session) {
  const device = devices.find(d => d.id === session.deviceId);
  if (!device) return 0;

  return session.periods.reduce((total, period) => {
    const end = period.endedAt || Date.now();
    const hours = Math.max(0, end - period.startedAt) / 3600000;
    const price = period.type === "single"
      ? device.singlePrice
      : device.doublePrice;

    return total + hours * price;
  }, 0);
}

function finishSession(sessionId) {
  const session = sessions.find(s => s.id === sessionId);
  if (!session || session.finishedAt) return;

  const now = Date.now();
  const current = session.periods[session.periods.length - 1];

  if (!current.endedAt) current.endedAt = now;

  session.finishedAt = now;
  saveData();
  render();

  alert("إجمالي الجلسة: " + calculateSession(session).toFixed(2) + " ج.م");
}

function addWithdrawal(amount, reason) {
  withdrawals.push({
    id: Date.now(),
    amount: Number(amount),
    reason,
    date: new Date().toISOString()
  });

  saveData();
}

function getWithdrawalsTotal() {
  const today = new Date().toDateString();

  return withdrawals
    .filter(item => new Date(item.date).toDateString() === today)
    .reduce((sum, item) => sum + item.amount, 0);
}

function addDrink(name, price) {
  drinks.push({ name, price: Number(price) });
  saveData();
  render();
}

function render() {
  const container = document.getElementById("devices");
  if (!container) return;

  container.innerHTML = devices.map(d => {
    const session = getActiveSession(d.id);

    if (!session) {
      return `
        <div class="device">
          <h3>${d.name}</h3>
          <p class="status">متاح</p>
          <p>فردي: ${d.singlePrice} ج.م / ساعة</p>
          <p>زوجي: ${d.doublePrice} ج.م / ساعة</p>
          <button onclick="startSession(${d.id}, 'single')">بدء فردي</button>
          <button onclick="startSession(${d.id}, 'double')">بدء زوجي</button>
        </div>
      `;
    }

    const current = session.periods[session.periods.length - 1];
    const amount = calculateSession(session).toFixed(2);
    const elapsed = Math.floor((Date.now() - current.startedAt) / 1000);
    const time = [
      Math.floor(elapsed / 3600),
      Math.floor((elapsed % 3600) / 60),
      elapsed % 60
    ].map(n => String(n).padStart(2, "0")).join(":");

    return `
      <div class="device">
        <h3>${d.name}</h3>
        <p class="status">قيد التشغيل</p>
        <p>النوع الحالي: ${current.type === "single" ? "فردي" : "زوجي"}</p>
        <p>الوقت الحالي: ${time}</p>
        <p class="price">الإجمالي: ${amount} ج.م</p>
        <button onclick="switchMode(${session.id}, '${current.type === "single" ? "double" : "single"}')">
          التحويل إلى ${current.type === "single" ? "زوجي" : "فردي"}
        </button>
        <button onclick="finishSession(${session.id})">إنهاء الجلسة</button>
      </div>
    `;
  }).join("");

  const drinksContainer = document.getElementById("drinks");
  if (drinksContainer) {
    drinksContainer.innerHTML = drinks.map(d =>
      `<p>${d.name} — ${d.price.toFixed(2)} ج.م</p>`
    ).join("");
  }

  const withdrawalElement = document.getElementById("withdrawTotal");
  if (withdrawalElement) {
    withdrawalElement.textContent =
      "إجمالي المسحوبات اليوم: " + getWithdrawalsTotal().toFixed(2) + " جنيه";
  }
}

saveData();
setInterval(() => {
  render();
}, 1000);

function renderHistory() {
  const container = document.getElementById("sessionHistory");
  if (!container) return;

  const completed = sessions
    .filter(session => session.finishedAt)
    .slice()
    .reverse();

  if (completed.length === 0) {
    container.innerHTML = "<p>لا توجد جلسات سابقة حتى الآن</p>";
    return;
  }

  container.innerHTML = completed.map(session => {
    const device = devices.find(d => d.id === session.deviceId);
    const deviceName = device ? device.name : "جهاز محذوف";

    const periods = session.periods.map(period => {
      const end = period.endedAt || session.finishedAt;
      const seconds = Math.floor((end - period.startedAt) / 1000);
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = seconds % 60;

      return `
        <p>
          ${period.type === "single" ? "فردي" : "زوجي"}:
          ${hours} ساعة و${minutes} دقيقة و${secs} ثانية
        </p>
      `;
    }).join("");

    const total = calculateSession(session).toFixed(2);

    return `
      <div class="device">
        <h3>${deviceName}</h3>
        <p>تاريخ الجلسة: ${new Date(session.startedAt).toLocaleString("ar-EG")}</p>
        ${periods}
        <p class="price">الإجمالي: ${total} ج.م</p>
      </div>
    `;
  }).join("");
}

const originalRenderWithHistory = render;

render = function() {
  originalRenderWithHistory();
  renderHistory();
};
function renderReports() {
  const today = new Date().toDateString();

  let singleRevenue = 0;
  let doubleRevenue = 0;

  sessions
    .filter(session =>
      session.finishedAt &&
      new Date(session.finishedAt).toDateString() === today
    )
    .forEach(session => {
      const device = devices.find(d => d.id === session.deviceId);
      if (!device) return;

      session.periods.forEach(period => {
        const end = period.endedAt || session.finishedAt;
        const hours = Math.max(0, end - period.startedAt) / 3600000;

        const price = period.type === "single"
          ? device.singlePrice
          : device.doublePrice;

        if (period.type === "single") {
          singleRevenue += hours * price;
        } else {
          doubleRevenue += hours * price;
        }
      });
    });

  const withdrawalsToday = withdrawals
    .filter(item =>
      new Date(item.date).toDateString() === today
    )
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const drinkRevenue = 0;
  const totalRevenue = singleRevenue + doubleRevenue + drinkRevenue;
  const netRevenue = totalRevenue - withdrawalsToday;

  document.getElementById("singleRevenue").textContent =
    "إيراد الفردي: " + singleRevenue.toFixed(2) + " ج.م";

  document.getElementById("doubleRevenue").textContent =
    "إيراد الزوجي: " + doubleRevenue.toFixed(2) + " ج.م";

  document.getElementById("drinkRevenue").textContent =
    "إيراد المشروبات: " + drinkRevenue.toFixed(2) + " ج.م";

  document.getElementById("totalRevenue").textContent =
    "إجمالي الإيرادات: " + totalRevenue.toFixed(2) + " ج.م";

  document.getElementById("reportWithdrawals").textContent =
    "المسحوبات: " + withdrawalsToday.toFixed(2) + " ج.م";

  document.getElementById("netRevenue").textContent =
    "صافي المتبقي: " + netRevenue.toFixed(2) + " ج.م";
}

const previousRenderWithReports = render;

render = function() {
  previousRenderWithReports();
  renderReports();
};
// سجل مبيعات المشروبات
let drinkSales = saved?.drinkSales || [];

// حفظ البيانات مع مبيعات المشروبات
function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    devices,
    sessions,
    withdrawals,
    drinks,
    drinkSales
  }));
}

// تسجيل طلب مشروب
function sellDrink() {
  const select = document.getElementById("drinkSelect");
  const quantityInput = document.getElementById("drinkQuantity");
  const message = document.getElementById("drinkOrderMessage");

  const index = Number(select.value);
  const quantity = Number(quantityInput.value);

  if (select.value === "" || !drinks[index] || quantity < 1 || !Number.isInteger(quantity)) {
    alert("اختار مشروب وحدد كمية صحيحة");
    return;
  }

  const drink = drinks[index];

  drinkSales.push({
    id: Date.now(),
    name: drink.name,
    quantity,
    unitPrice: Number(drink.price),
    total: Number(drink.price) * quantity,
    date: new Date().toISOString()
  });

  saveData();
  render();

  message.textContent = "تم إضافة الطلب للفاتورة بنجاح";
  quantityInput.value = 1;
}

// عرض قائمة المشروبات وسجل المبيعات
function renderDrinkOrders() {
  const select = document.getElementById("drinkSelect");

  if (select) {
    const currentValue = select.value;

    select.innerHTML =
      '<option value="">اختار المشروب</option>' +
      drinks.map((drink, index) =>
        `<option value="${index}">${drink.name} - ${Number(drink.price).toFixed(2)} ج.م</option>`
      ).join("");

    if (currentValue !== "" && drinks[currentValue]) {
      select.value = currentValue;
    }
  }

  const container = document.getElementById("drinkSales");

  if (!container) return;

  const today = new Date().toDateString();

  const todaySales = drinkSales.filter(sale =>
    new Date(sale.date).toDateString() === today
  );

  if (todaySales.length === 0) {
    container.innerHTML = "<p>لا توجد طلبات مشروبات اليوم</p>";
    return;
  }

  container.innerHTML = todaySales.slice().reverse().map(sale => `
    <div class="device">
      <p>${sale.name}</p>
      <p>الكمية: ${sale.quantity}</p>
      <p>سعر الوحدة: ${sale.unitPrice.toFixed(2)} ج.م</p>
      <p class="price">الإجمالي: ${sale.total.toFixed(2)} ج.م</p>
      <p>الوقت: ${new Date(sale.date).toLocaleTimeString("ar-EG")}</p>
    </div>
  `).join("");
}

// تحديث التقارير لتشمل مبيعات المشروبات
function renderReports() {
  const today = new Date().toDateString();

  let singleRevenue = 0;
  let doubleRevenue = 0;

  sessions
    .filter(session =>
      session.finishedAt &&
      new Date(session.finishedAt).toDateString() === today
    )
    .forEach(session => {
      const device = devices.find(d => d.id === session.deviceId);
      if (!device) return;

      session.periods.forEach(period => {
        const end = period.endedAt || session.finishedAt;
        const hours = Math.max(0, end - period.startedAt) / 3600000;

        const price = period.type === "single"
          ? device.singlePrice
          : device.doublePrice;

        if (period.type === "single") {
          singleRevenue += hours * price;
        } else {
          doubleRevenue += hours * price;
        }
      });
    });

  const drinkRevenue = drinkSales
    .filter(sale => new Date(sale.date).toDateString() === today)
    .reduce((sum, sale) => sum + Number(sale.total), 0);

  const withdrawalsToday = withdrawals
    .filter(item => new Date(item.date).toDateString() === today)
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const totalRevenue = singleRevenue + doubleRevenue + drinkRevenue;
  const netRevenue = totalRevenue - withdrawalsToday;

  document.getElementById("singleRevenue").textContent =
    "إيراد الفردي: " + singleRevenue.toFixed(2) + " ج.م";

  document.getElementById("doubleRevenue").textContent =
    "إيراد الزوجي: " + doubleRevenue.toFixed(2) + " ج.م";

  document.getElementById("drinkRevenue").textContent =
    "إيراد المشروبات: " + drinkRevenue.toFixed(2) + " ج.م";

  document.getElementById("totalRevenue").textContent =
    "إجمالي الإيرادات: " + totalRevenue.toFixed(2) + " ج.م";

  document.getElementById("reportWithdrawals").textContent =
    "المسحوبات: " + withdrawalsToday.toFixed(2) + " ج.م";

  document.getElementById("netRevenue").textContent =
    "صافي المتبقي: " + netRevenue.toFixed(2) + " ج.م";
}

// تحديث العرض مع كل تحديث للصفحة
const previousRenderWithDrinks = render;

render = function() {
  previousRenderWithDrinks();
  renderDrinkOrders();
  renderReports();
};

saveData();
render();
