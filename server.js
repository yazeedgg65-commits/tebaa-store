const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const DATA_DIR = path.join(__dirname, 'data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

// إعدادات قراءة البيانات والملفات الثابتة
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// إنشاء مجلد وملف حفظ الطلبات تلقائياً إذا لم يكونا موجودين
function initStorage() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(ORDERS_FILE)) {
    fs.writeFileSync(ORDERS_FILE, JSON.stringify([], null, 2), 'utf8');
  }
}

function readOrders() {
  initStorage();
  try {
    const raw = fs.readFileSync(ORDERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('خطأ في قراءة ملف الطلبات:', err.message);
    return [];
  }
}

function writeOrders(ordersList) {
  initStorage();
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(ordersList, null, 2), 'utf8');
}

function generateOrderId() {
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `TB-${randomNum}`;
}

function logOrderToConsole(order) {
  console.log('\n======================================================');
  console.log('               طلب جديد في متجر تباع');
  console.log('======================================================');
  console.log(`رقم الطلب : ${order.id}`);
  console.log(`الكمية    : ${order.quantity}`);
  console.log(`الاسم     : ${order.customName}`);
  console.log(`الشكل    : ${order.style}`);
  console.log(`ملاحظات   : ${order.notes}`);
  console.log(`الحالة    : ${order.status}`);
  console.log(`الوقت     : ${order.createdAt}`);
  console.log('======================================================\n');
}

// استقبال طلب جديد من الواجهة
app.post('/api/order', (req, res) => {
  const { quantity, customName, style, notes } = req.body;

  const parsedQty = Number(quantity);
  const cleanName = typeof customName === 'string' ? customName.trim() : '';

  if (!parsedQty || parsedQty < 1 || !cleanName) {
    return res.status(400).json({
      success: false,
      message: 'تأكد من إدخال كمية صحيحة (أكبر من 0) وكتابة الاسم المطلوب.'
    });
  }

  const orders = readOrders();

  const newOrder = {
    id: generateOrderId(),
    quantity: parsedQty,
    customName: cleanName,
    style: style && String(style).trim() ? String(style).trim() : 'كلاسيك أبيض وأسود',
    notes: notes && String(notes).trim() ? String(notes).trim() : 'لا يوجد',
    status: 'جديد',
    createdAt: new Date().toLocaleString('en-US', { hour12: true })
  };

  orders.unshift(newOrder);
  writeOrders(orders);
  logOrderToConsole(newOrder);

  return res.status(201).json({
    success: true,
    order: newOrder
  });
});

// جلب جميع الطلبات المحفوظة
app.get('/api/orders', (req, res) => {
  const orders = readOrders();
  return res.json({
    success: true,
    count: orders.length,
    orders
  });
});

// تحديث حالة الطلب (مثال: قيد التنفيذ / مكتمل / ملغي)
app.patch('/api/orders/:id/status', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const allowedStatuses = ['جديد', 'قيد التنفيذ', 'مكتمل', 'ملغي'];
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'حالة الطلب غير صالحة.'
    });
  }

  const orders = readOrders();
  const target = orders.find((item) => item.id === id);

  if (!target) {
    return res.status(404).json({
      success: false,
      message: 'الطلب غير موجود.'
    });
  }

  target.status = status;
  writeOrders(orders);

  return res.json({
    success: true,
    order: target
  });
});

// التحقق من جاهزية السيرفر
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    store: 'تباع',
    status: 'online',
    port: PORT
  });
});

initStorage();

app.listen(PORT, () => {
  console.log('------------------------------------------------------');
  console.log(`متجر تباع يعمل الآن على: http://localhost:${PORT}`);
  console.log(`ملف حفظ الطلبات: ${ORDERS_FILE}`);
  console.log('------------------------------------------------------');
});
