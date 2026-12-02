const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// لتفعيل قراءة بيانات JSON والنماذج
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// تقديم الملفات الثابتة من مجلد public
app.use(express.static(path.join(__dirname, 'public')));

// تخزين الطلبات مؤقتاً في السيرفر (تقدر تربطها بويب هوك ديسكورد أو تيليجرام لاحقاً)
let orders = [];

// استقبال طلب جديد من المتجر
app.post('/api/order', (req, res) => {
  const { quantity, customName, style, notes } = req.body;

  if (!quantity || !customName) {
    return res.status(400).json({
      success: false,
      message: 'يرجى إدخال الكمية والاسم المطلوب.'
    });
  }

  const newOrder = {
    id: 'TB-' + Math.floor(1000 + Math.random() * 9000),
    quantity: Number(quantity),
    customName: customName.trim(),
    style: style || 'افتراضي',
    notes: notes ? notes.trim() : 'لا يوجد',
    createdAt: new Date().toLocaleString('en-US', { hour12: true })
  };

  orders.unshift(newOrder);

  // طباعة الطلب في شاشة الأوامر (CMD / Terminal) بشكل مرتب
  console.log('\n================ [ طلب جديد في متجر تباع ] ================');
  console.log(`رقم الطلب : ${newOrder.id}`);
  console.log(`الكمية    : ${newOrder.quantity}`);
  console.log(`الاسم     : ${newOrder.customName}`);
  console.log(`الشكل    : ${newOrder.style}`);
  console.log(`ملاحظات   : ${newOrder.notes}`);
  console.log(`الوقت     : ${newOrder.createdAt}`);
  console.log('===========================================================\n');

  res.status(201).json({
    success: true,
    order: newOrder
  });
});

// جلب جميع الطلبات (للعرض السريع أو لوحة التحكم)
app.get('/api/orders', (req, res) => {
  res.json({ success: true, orders });
});

app.listen(PORT, () => {
  console.log(`متجر تباع شغال الآن على الرابط: http://localhost:${PORT}`);
});
