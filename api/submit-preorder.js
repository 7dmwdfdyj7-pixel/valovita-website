/**
 * VALOVITA v2 — Vercel Serverless Function
 * /api/submit-preorder
 *
 * Vercel Dashboard'da aşağıdaki Environment Variables tanımlanmalıdır:
 *   SMTP_HOST      → ör. smtp.gmail.com
 *   SMTP_PORT      → ör. 587
 *   SMTP_USER      → Gmail adresiniz (ör. you@gmail.com)
 *   SMTP_PASS      → Gmail Uygulama Şifresi (16 hane)
 *   MAIL_TO        → melekmelek783@gmail.com  (opsiyonel, sabit de bırakılabilir)
 *
 * Gmail Uygulama Şifresi alma:
 *   Google Hesabı → Güvenlik → 2 Adımlı Doğrulama → Uygulama Şifreleri
 */

const nodemailer = require('nodemailer');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=UTF-8');

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Yöntem desteklenmiyor.' });
  }

  /* Vercel JSON body'yi otomatik parse eder */
  const { name, email, phone, product } = req.body || {};

  const safeName    = String(name    || '').trim();
  const safeEmail   = String(email   || '').trim();
  const safePhone   = String(phone   || '').trim();
  const safeProduct = String(product || '').trim();

  /* ─── Doğrulama ─── */
  if (safeName.length < 2) {
    return res.json({ success: false, message: 'Lütfen adınızı ve soyadınızı giriniz.' });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(safeEmail)) {
    return res.json({ success: false, message: 'Geçerli bir e-posta adresi giriniz.' });
  }

  if (!/^[0-9]{10,}$/.test(safePhone)) {
    return res.json({ success: false, message: 'Geçerli bir telefon numarası giriniz (en az 10 rakam).' });
  }

  /* ─── SMTP Bağlantısı ─── */
  const transporter = nodemailer.createTransport({
    host:   process.env.SMTP_HOST || 'smtp.gmail.com',
    port:   Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const to = process.env.MAIL_TO || 'melekmelek783@gmail.com';

  const text =
    `Yeni bir ön sipariş talebi alındı.\n` +
    `${'─'.repeat(40)}\n\n` +
    `Ürün        : ${safeProduct}\n` +
    `Ad Soyad    : ${safeName}\n` +
    `E-posta     : ${safeEmail}\n` +
    `Telefon     : ${safePhone}\n\n` +
    `${'─'.repeat(40)}\n` +
    `VALOVITA Ön Sipariş Sistemi\n`;

  try {
    await transporter.sendMail({
      from:    `VALOVITA <${process.env.SMTP_USER}>`,
      to,
      replyTo: safeEmail,
      subject: 'Yeni Ön Sipariş Talebi',
      text,
    });

    return res.json({
      success: true,
      message: 'Ön sipariş talebiniz başarıyla alındı! En kısa sürede sizinle iletişime geçeceğiz.'
    });
  } catch (err) {
    console.error('VALOVITA mail error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'E-posta gönderilemedi. Lütfen daha sonra tekrar deneyiniz.'
    });
  }
};
