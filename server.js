const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const UNIT_PRICE_SAR = 0.50;

const DATA_DIR = path.join(__dirname, 'data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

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
    console.error('خطأ في قراءة الطلبات:', err.message);
    return [];
  }
}

function writeOrders(ordersList) {
  initStorage();
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(ordersList, null, 2), 'utf8');
}

// التحقق من رمز الدفع مع بوابة الدفع في بيئة الإنتاج
async function verifyPayment(paymentToken, expectedAmountSAR) {
  if (!paymentToken) return false;
  // اربط هنا استدعاء API بوابة الدفع (Moyasar أو Tap) بمفتاحك السري في متغيرات البيئة
  return Boolean(process.env.PAYMENT_SECRET_KEY && paymentToken);
}

app.post('/api/order', async (req, res) => {
  const { quantity, customName, style, notes, paymentToken } = req.body;

  const parsedQty = Number(quantity);
  const cleanName = typeof customName === 'string' ? customName.trim() : '';

  if (!parsedQty || parsedQty < 1 || !cleanName) {
    return res.status(400).json({
      success: false,
      message: 'يرجى إدخال كمية صحيحة والاسم المطلوب.'
    });
  }

  const amountSAR = Number((parsedQty * UNIT_PRICE_SAR).toFixed(2));
  const paid = await verifyPayment(paymentToken, amountSAR);

  if (!paid) {
    return res.status(402).json({
      success: false,
      message: 'لم يتم التحقق من عملية الدفع. اربط بوابة الدفع ومفتاحها السري أولاً.'
    });
  }

  const orders = readOrders();
  const newOrder = {
    id: `TB-${Math.floor(1000 + Math.random() * 9000)}`,
    quantity: parsedQty,
    amountSAR: amountSAR.toFixed(2),
    currency: 'SAR',
    customName: cleanName,
    style: style && String(style).trim() ? String(style).trim() : 'كلاسيك أبيض وأسود',
    notes: notes && String(notes).trim() ? String(notes).trim() : 'لا يوجد',
    status: 'مدفوع',
    createdAt: new Date().toLocaleString('en-US', { hour12: true })
  };

  orders.unshift(newOrder);
  writeOrders(orders);

  return res.status(201).json({
    success: true,
    order: newOrder
  });
});

app.get('/api/orders', (req, res) => {
  const orders = readOrders();
  return res.json({
    success: true,
    count: orders.length,
    orders
  });
});

initStorage();

app.listen(PORT, () => {
  console.log(`متجر تباع شغال على http://localhost:${PORT}`);
});
