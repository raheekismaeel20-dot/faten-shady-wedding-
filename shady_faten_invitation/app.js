/* إعدادات الدعوة */
const CONFIG = {
  weddingDate: '2026-12-15T00:00:00', // التاريخ فقط؛ لا يتم عرض ساعة للحفل
  musicFile: 'assets/wedding-song.mp3'
};

const $ = (id) => document.getElementById(id);
const intro = $('intro');
let hasOpened = false;
async function startMusic() {
  const audio = $('weddingAudio');
  if (!audio) return;
  try { await audio.play(); $('musicIcon').textContent = 'Ⅱ'; $('musicLabel').textContent = 'إيقاف الموسيقى'; $('musicToggle').setAttribute('aria-label','إيقاف الموسيقى'); }
  catch { /* المتصفح قد يمنع التشغيل التلقائي حتى أول تفاعل من الزائر */ }
}
function openInvitation() {
  if (hasOpened) return;
  hasOpened = true;
  startMusic();
  // Cross-fade only: the envelope artwork itself never moves, scales, or stretches.
  $('invitation').classList.add('visible');
  intro.classList.add('hide');
  document.body.classList.remove('locked');
  setTimeout(() => { intro.remove(); beginAutoScroll(); }, 1100);
}
$('waxSeal').addEventListener('click', (e) => { e.stopPropagation(); openInvitation(); });
$('openInvite').addEventListener('click', openInvitation);
$('envelopeStage').addEventListener('click', openInvitation);
$('envelopeStage').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') openInvitation(); });
const skipIntro = $('skipIntro');
if (skipIntro) skipIntro.addEventListener('click', openInvitation);

// العد التنازلي حتى بداية يوم 15 ديسمبر، دون إظهار ساعة المناسبة.
const targetDate = new Date(CONFIG.weddingDate).getTime();
function updateCountdown() {
  const diff = targetDate - Date.now();
  if (diff <= 0) {
    ['days','hours','minutes','seconds'].forEach(id => $(id).textContent = '00');
    return;
  }
  const values = {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000)
  };
  Object.entries(values).forEach(([id, value]) => $(id).textContent = String(value).padStart(2, '0'));
}
updateCountdown(); setInterval(updateCountdown, 1000);

// تقويم ديسمبر 2026 مع تمييز يوم 15.
(function renderCalendar() {
  const firstDay = new Date(2026, 11, 1).getDay();
  const daysInMonth = 31;
  const grid = $('calendarDays');
  for (let i = 0; i < firstDay; i++) { const blank = document.createElement('span'); blank.className = 'empty'; blank.textContent = '0'; grid.appendChild(blank); }
  for (let day = 1; day <= daysInMonth; day++) {
    const cell = document.createElement('span'); cell.textContent = day;
    if (day === 15) cell.className = 'selected';
    grid.appendChild(cell);
  }
})();

// ظهور الأقسام تدريجيًا أثناء التمرير.
const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) { entry.target.classList.add('in'); revealObserver.unobserve(entry.target); }
}), { threshold: 0.12 });
document.querySelectorAll('.section-shell').forEach(el => revealObserver.observe(el));

// الموسيقى: نحاول التشغيل عند فتح الرابط، ثم نعيد المحاولة عند أول تفاعل لسياسات المتصفحات.
const audio = $('weddingAudio');
const musicButton = $('musicToggle');
const musicLabel = $('musicLabel');
audio.volume = 0.72;
audio.play().then(() => {
  $('musicIcon').textContent = 'Ⅱ'; musicLabel.textContent = 'إيقاف الموسيقى';
}).catch(() => {
  musicLabel.textContent = 'اضغط لفتح الدعوة';
});
musicButton.addEventListener('click', async () => {
  try {
    if (audio.paused) { await audio.play(); $('musicIcon').textContent = 'Ⅱ'; musicLabel.textContent = 'إيقاف الموسيقى'; musicButton.setAttribute('aria-label','إيقاف الموسيقى'); }
    else { audio.pause(); $('musicIcon').textContent = '▶'; musicLabel.textContent = 'تشغيل الموسيقى'; musicButton.setAttribute('aria-label','تشغيل الموسيقى'); }
  } catch { musicLabel.textContent = 'اضغط لفتح الدعوة أولًا'; }
});
audio.addEventListener('pause', () => { $('musicIcon').textContent = '▶'; musicLabel.textContent = 'تشغيل الموسيقى'; });
audio.addEventListener('play', () => { $('musicIcon').textContent = 'Ⅱ'; musicLabel.textContent = 'إيقاف الموسيقى'; });

// تمرير تلقائي هادئ بعد فتح الدعوة، ويتوقف فور لمس الشاشة أو استخدام لوحة المفاتيح.
let autoScrollTimer = null;
function beginAutoScroll() {
  if (autoScrollTimer) clearInterval(autoScrollTimer);
  let last = performance.now();
  ['wheel','touchstart','pointerdown','keydown'].forEach(type => window.addEventListener(type, stopAutoScroll, {passive:true}));
  autoScrollTimer = setInterval(() => {
    const now = performance.now();
    const delta = Math.min(60, now - last); last = now;
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
      clearInterval(autoScrollTimer); autoScrollTimer = null; return;
    }
    window.scrollBy(0, delta * 0.022);
  }, 40);
}
function stopAutoScroll() {
  if (autoScrollTimer) { clearInterval(autoScrollTimer); autoScrollTimer = null; }
  ['wheel','touchstart','pointerdown','keydown'].forEach(type => window.removeEventListener(type, stopAutoScroll));
}
// إرسال الرد إلى Netlify Forms دون واتساب أو Google Sheets.
$('rsvpForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const status = $('rsvpStatus');
  const button = $('submitRsvp');
  if (!form.reportValidity()) return;
  button.disabled = true;
  button.textContent = 'جارٍ تسجيل الرد…';
  status.textContent = '';
  try {
    const body = new URLSearchParams(new FormData(form)).toString();
    const response = await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    });
    if (!response.ok) throw new Error('submission failed');
    form.reset();
    form.hidden = true;
    $('afterSubmit').classList.add('show');
    status.textContent = 'تم تسجيل ردكم بنجاح، شكرًا لكم.';
  } catch {
    status.textContent = 'تعذر تسجيل الرد الآن. يرجى المحاولة مرة أخرى لاحقًا.';
    button.disabled = false;
    button.textContent = 'تأكيد الرد';
  }
});
