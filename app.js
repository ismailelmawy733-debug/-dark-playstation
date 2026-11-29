
const devices = [
  { id: 1, name: "Device 01", singlePrice: 50, doublePrice: 70 },
  { id: 2, name: "Device 02", singlePrice: 30, doublePrice: 50 },
  { id: 3, name: "Device 03", singlePrice: 30, doublePrice: 50 }
];

let sessions = [];
let withdrawals = [];
let drinks = [
  { name: "قهوه", price: 20 },
  { name: "نسكافيه كوفى ميكس", price: 20 },
  { name: "شاى", price: 15 }
];

function addDevice(name, singlePrice, doublePrice) {
  devices.push({
    id: Date.now(),
    name,
    singlePrice,
    doublePrice
  });
}

function startSession(deviceId, type = "single") {
  const session = {
    deviceId,
    startedAt: Date.now(),
    periods: [{ type, startedAt: Date.now(), endedAt: null }]
  };
  sessions.push(session);
  return session;
}

function switchMode(session, type) {
  const current = session.periods[session.periods.length - 1];
  if (current.endedAt) return;
  current.endedAt = Date.now();
  session.periods.push({
    type,
    startedAt: Date.now(),
    endedAt: null
  });
}

function finishSession(session) {
  const current = session.periods[session.periods.length - 1];
  if (!current.endedAt) current.endedAt = Date.now();
  session.finishedAt = Date.now();
  return calculateSession(session);
}

function calculateSession(session) {
  const device = devices.find(d => d.id === session.deviceId);
  return session.periods.reduce((total, period) => {
    const end = period.endedAt || Date.now();
    const hours = (end - period.startedAt) / 3600000;
    const price = period.type === "single"
      ? device.singlePrice
      : device.doublePrice;
    return total + hours * price;
  }, 0);
}

function addWithdrawal(amount, reason) {
  withdrawals.push({
    amount: Number(amount),
    reason,
    date: new Date().toISOString()
  });
}

function getWithdrawalsTotal() {
  return withdrawals.reduce((sum, item) => sum + item.amount, 0);
}

function addDrink(name, price) {
  drinks.push({ name, price: Number(price) });
}
