/* ═══════════════════════════════════════════════════════════
   VALOVITA v2 — script.js
   Form verisi JSON olarak /api/submit-preorder adresine gönderilir.
   Hostinger'da .htaccess bu yolu submit-preorder.php'ye yönlendirir.
   Vercel'da api/submit-preorder.js fonksiyonu devreye girer.
═══════════════════════════════════════════════════════════ */

const PRODUCTS = [
  {
    filename:    'kandela.png',
    name:        'Kandela',
    description: 'Seramik gövde, üçlü sıcak ışık. Sadeliğin zarafeti.'
  },
  {
    filename:    'kristal nikel.png',
    name:        'Kristal Nikel',
    description: 'Nikel aksam, kristal cam. Endüstriyel şıklık.'
  },
  {
    filename:    'kristal pirinç.png',
    name:        'Kristal Pirinç',
    description: 'Pirinç zemin üzerinde parlayan kristal ışık.'
  },
  {
    filename:    'solaris.png',
    name:        'Solaris',
    description: 'Taşınabilir, kablosuz. Işığı dilediğin yere götür.'
  }
];

const IMG_BASE   = 'assets/valovita web görseller/';
const FORM_ENDPOINT = '/api/submit-preorder';

let currentIndex   = 0;
let isTransitioning = false;

/* ─── Yardımcılar ─── */
function imgSrc(filename) {
  return encodeURI(IMG_BASE + filename);
}

function pad(n) {
  return String(n).padStart(2, '0');
}

/* ─── Küçük resimleri oluştur ─── */
function buildThumbnails() {
  const strip = document.getElementById('thumbnails');
  strip.innerHTML = '';

  PRODUCTS.forEach((p, i) => {
    const el = document.createElement('div');
    el.className = 'thumb' + (i === 0 ? ' active' : '');
    el.setAttribute('role', 'button');
    el.tabIndex = 0;
    el.setAttribute('aria-label', p.name);
    el.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');

    el.innerHTML = `
      <div class="thumb-img-wrap">
        <img src="${imgSrc(p.filename)}" alt="${p.name}" class="thumb-img" loading="lazy" draggable="false">
      </div>
      <span class="thumb-name">${p.name}</span>
    `;

    el.addEventListener('click', () => selectProduct(i));
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectProduct(i); }
    });

    strip.appendChild(el);
  });
}

/* ─── Ürün seç ─── */
function selectProduct(index) {
  if (isTransitioning || index === currentIndex) return;
  isTransitioning = true;

  const p    = PRODUCTS[index];
  const main = document.getElementById('mainImg');
  const gN   = document.getElementById('galleryName');
  const gD   = document.getElementById('galleryDesc');

  main.classList.add('fade-out');
  gN.style.opacity = '0';
  gD.style.opacity = '0';

  setTimeout(() => {
    main.src = imgSrc(p.filename);
    main.alt = p.name;

    document.getElementById('formImg').src             = imgSrc(p.filename);
    document.getElementById('formImg').alt             = p.name;
    document.getElementById('formProductName').textContent = p.name;
    document.getElementById('selectedProduct').value       = p.name;
    document.getElementById('counter').textContent         = `${pad(index + 1)} / ${pad(PRODUCTS.length)}`;
    gN.textContent = p.name;
    gD.textContent = p.description;

    main.classList.remove('fade-out');
    gN.style.opacity = '1';
    gD.style.opacity = '1';

    document.querySelectorAll('.thumb').forEach((el, i) => {
      el.classList.toggle('active', i === index);
      el.setAttribute('aria-pressed', i === index ? 'true' : 'false');
    });

    currentIndex = index;
    isTransitioning = false;
  }, 230);
}

/* ─── Telefon: sadece rakam ─── */
const phoneInput = document.getElementById('phoneInput');

phoneInput.addEventListener('input', function () {
  const pos     = this.selectionStart;
  const cleaned = this.value.replace(/[^0-9]/g, '');
  if (this.value !== cleaned) {
    this.value = cleaned;
    try { this.setSelectionRange(pos - 1, pos - 1); } catch (_) {}
  }
});

phoneInput.addEventListener('keydown', function (e) {
  const allow = ['Backspace','Delete','ArrowLeft','ArrowRight','Tab','Home','End','Enter'];
  if (!allow.includes(e.key) && !/^[0-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
  }
});

phoneInput.addEventListener('paste', function (e) {
  e.preventDefault();
  const text   = (e.clipboardData || window.clipboardData).getData('text');
  const digits = text.replace(/[^0-9]/g, '');
  document.execCommand('insertText', false, digits);
});

/* ─── Form gönderimi ─── */
document.getElementById('preorderForm').addEventListener('submit', function (e) {
  e.preventDefault();

  const form   = this;
  const btn    = document.getElementById('submitBtn');
  const msgEl  = document.getElementById('formMsg');

  const name    = form.querySelector('[name="name"]').value.trim();
  const email   = form.querySelector('[name="email"]').value.trim();
  const phone   = form.querySelector('[name="phone"]').value.trim();
  const product = document.getElementById('selectedProduct').value;

  /* Önceki hataları temizle */
  msgEl.className   = 'form-msg';
  msgEl.textContent = '';
  form.querySelectorAll('.field input').forEach(i => i.classList.remove('field-error'));

  /* İstemci tarafı doğrulama */
  if (name.length < 2) {
    return showError(form.querySelector('[name="name"]'), msgEl, 'Lütfen adınızı ve soyadınızı giriniz.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return showError(form.querySelector('[name="email"]'), msgEl, 'Geçerli bir e-posta adresi giriniz.');
  }
  if (!/^[0-9]{10,}$/.test(phone)) {
    return showError(form.querySelector('[name="phone"]'), msgEl, 'Geçerli bir telefon numarası giriniz (en az 10 rakam).');
  }

  btn.disabled    = true;
  btn.textContent = 'GÖNDERİLİYOR...';

  fetch(FORM_ENDPOINT, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ name, email, phone, product })
  })
    .then(res => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(data => {
      if (data.success) {
        msgEl.className   = 'form-msg msg-success';
        msgEl.textContent = data.message;
        form.reset();
        phoneInput.value = '';
      } else {
        msgEl.className   = 'form-msg msg-error';
        msgEl.textContent = data.message || 'Bir hata oluştu. Lütfen tekrar deneyiniz.';
      }
    })
    .catch(() => {
      msgEl.className   = 'form-msg msg-error';
      msgEl.textContent = 'Bağlantı hatası. Lütfen internet bağlantınızı kontrol ediniz.';
    })
    .finally(() => {
      btn.disabled    = false;
      btn.textContent = 'ÖN SİPARİŞ LİSTESİNE KATIL';
    });
});

function showError(inputEl, msgEl, text) {
  if (inputEl) inputEl.classList.add('field-error');
  msgEl.className   = 'form-msg msg-error';
  msgEl.textContent = text;
  if (inputEl) inputEl.focus();
}

/* ─── Klavye navigasyonu ─── */
document.addEventListener('keydown', e => {
  if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
  if (document.activeElement && document.activeElement.classList.contains('thumb')) {
    const next = e.key === 'ArrowRight'
      ? Math.min(currentIndex + 1, PRODUCTS.length - 1)
      : Math.max(currentIndex - 1, 0);
    selectProduct(next);
    document.querySelectorAll('.thumb')[next].focus();
  }
});

/* ─── Başlangıç ─── */
buildThumbnails();

const first = PRODUCTS[0];
document.getElementById('mainImg').src             = imgSrc(first.filename);
document.getElementById('mainImg').alt             = first.name;
document.getElementById('formImg').src             = imgSrc(first.filename);
document.getElementById('formImg').alt             = first.name;
document.getElementById('formProductName').textContent = first.name;
document.getElementById('selectedProduct').value       = first.name;
document.getElementById('galleryName').textContent     = first.name;
document.getElementById('galleryDesc').textContent     = first.description;
document.getElementById('counter').textContent         = `01 / ${pad(PRODUCTS.length)}`;
