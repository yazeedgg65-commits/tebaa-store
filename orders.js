const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

function initOrdersStorage() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(ORDERS_FILE)) {
    fs.writeFileSync(ORDERS_FILE, JSON.stringify([], null, 2), 'utf8');
  }
}

function getAllOrders() {
  initOrdersStorage();
  try {
    const raw = fs.readFileSync(ORDERS_FILE, 'utf8');
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (err) {
    console.error('خطأ في قراءة الطلبات:', err.message);
    return [];
  }
}

function saveOrders(orders) {
  initOrdersStorage();
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), 'utf8');
}

function createOrder({ quantity, customName, style, notes }) {
  const parsedQty = Number(quantity);
  const cleanName = typeof customName === 'string' ? customName.trim() : '';

  if (!parsedQty || parsedQty < 1 || !cleanName) {
    return { error: 'يرجى إدخال كمية صحيحة والاسم المطلوب.' };
  }

  const orders = getAllOrders();
  const order = {
    id: `TB-${Math.floor(1000 + Math.random() * 9000)}`,
    quantity: parsedQty,
    customName: cleanName,
    style: style && String(style).trim() ? String(style).trim() : 'كلاسيك أبيض وأسود',
    notes: notes && String(notes).trim() ? String(notes).trim() : 'لا يوجد',
    status: 'جديد',
    createdAt: new Date().toLocaleString('en-US', { hour12: true })
  };

  orders.unshift(order);
  saveOrders(orders);
  return { order };
}

function updateOrderStatus(id, status) {
  const allowed = ['جديد', 'قيد التنفيذ', 'مكتمل', 'ملغي'];
  if (!allowed.includes(status)) {
    return { error: 'حالة غير صالحة.' };
  }

  const orders = getAllOrders();
  const target = orders.find((item) => item.id === id);
  if (!target) {
    return { error: 'الطلب غير موجود.' };
  }

  target.status = status;
  saveOrders(orders);
  return { order: target };
}

module.exports = {
  getAllOrders,
  createOrder,
  updateOrderStatus
};
