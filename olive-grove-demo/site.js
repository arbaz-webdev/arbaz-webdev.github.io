const recommendations = {
  ongoing: 'Ongoing bookkeeping',
  'catch-up': 'One-off bookkeeping catch-up',
  admin: 'Business admin support',
  'reporting-tax': 'Financial reporting or a tax return',
};

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

const bulletinPlayers = document.querySelectorAll('[data-bulletin-play]');
for (const toggle of bulletinPlayers) {
  const video = document.getElementById(toggle.getAttribute('aria-controls'));
  let inView = false;
  let manualPlay;

  function updateLabel() {
    const action = video.paused ? 'Play' : 'Pause';
    toggle.textContent = `${action} animation`;
    toggle.setAttribute('aria-label', `${action} Week ${toggle.dataset.bulletinPlay} animation`);
  }
  function syncPlayback() {
    const shouldPlay = manualPlay ?? !motionPreference.matches;
    if (inView && !document.hidden && shouldPlay) video.play().catch(updateLabel);
    else video.pause();
  }
  toggle.addEventListener('click', () => {
    manualPlay = video.paused;
    if (manualPlay) video.play().catch(updateLabel);
    else video.pause();
  });
  video.addEventListener('play', updateLabel);
  video.addEventListener('pause', updateLabel);
  motionPreference.addEventListener('change', () => {
    manualPlay = undefined;
    syncPlayback();
  });
  document.addEventListener('visibilitychange', syncPlayback);
  updateLabel();
  toggle.hidden = false;
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= .3;
      syncPlayback();
    }, { threshold: .3 });
    observer.observe(video);
  }
}

function scrollToSection(event) {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || motionPreference.matches) return;
  const target = document.getElementById(event.currentTarget.hash.slice(1));
  if (!target) return;

  // Set the fragment without the browser's immediate jump. Back still restores the starting point.
  if (location.hash !== event.currentTarget.hash) {
    try { history.pushState(null, '', event.currentTarget.hash); }
    catch { return; }
  }
  event.preventDefault();
  activeScroll?.abort();
  const controller = new AbortController();
  activeScroll = controller;
  const { signal } = controller;
  const start = window.scrollY;
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  const destination = Math.max(0, Math.min(start + target.getBoundingClientRect().top - margin, document.documentElement.scrollHeight - innerHeight));
  const distance = destination - start;
  const duration = Math.min(1200, 760 + Math.abs(distance) * .25);
  const began = performance.now();
  let frame;
  function stop() { controller.abort(); }
  function finish() {
    window.scrollTo(0, destination);
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    stop();
  }
  function advance(now) {
    const progress = Math.min(1, (now - began) / duration);
    if (progress >= 1 || Math.abs(distance) < 2) { finish(); return; }
    const eased = (1 - Math.cos(Math.PI * progress)) / 2;
    window.scrollTo(0, start + distance * eased);
    frame = requestAnimationFrame(advance);
  }
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame);
    activeScroll = null;
  }, { once: true });
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'popstate', 'pagehide']) {
    window.addEventListener(type, stop, { passive: true, signal });
  }
  motionPreference.addEventListener('change', finish, { signal });
  frame = requestAnimationFrame(advance);
}

let activeScroll;
for (const link of document.querySelectorAll('.jump-links a[href^="#"], .home-copy a[href="#services"]')) {
  link.addEventListener('click', scrollToSection);
}

if ('IntersectionObserver' in window && 'animate' in Element.prototype) {
  const running = new Set();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (motionPreference.matches || entry.target.contains(document.activeElement)) continue;
      if (entry.target.matches('.case-ongoing, .case-admin')) entry.target.classList.add('paper-in-view');
      const photo = entry.target.matches('figure, img');
      const frames = photo
        ? [{ clipPath: 'inset(0 0 8% 0)' }, { clipPath: 'inset(0)' }]
        : [{ opacity: .75, transform: 'translateY(20px)' }, { opacity: 1, transform: 'translateY(0)' }];
      const animation = entry.target.animate(frames, { duration: photo ? 740 : 540, easing: 'cubic-bezier(.2,.72,.2,1)' });
      running.add(animation);
      animation.onfinish = animation.oncancel = () => running.delete(animation);
    }
  }, { threshold: .07 });
  motionPreference.addEventListener('change', () => {
    if (motionPreference.matches) for (const animation of running) animation.cancel();
  });
  for (const item of document.querySelectorAll('[data-reveal], .section-lead, .steps li, .bulletin-art, .detail-row > div:first-child, .working-inner dl > div, .closing-inner h2')) {
    if (!item.closest('.subhero') || item.matches('img, figure')) observer.observe(item);
  }
}

// Move only the artwork. Link hit areas and keyboard focus stay in place.
const pointerMotion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
for (const surface of document.querySelectorAll('.home-stage, .case-tile')) {
  const artwork = surface.querySelector('.hero-scene img, .case-art-inner');
  if (!artwork) continue;
  const isPaper = artwork.classList.contains('case-art-inner');
  let frame = 0;
  let clientX = 0;
  let clientY = 0;

  function paintPosition() {
    frame = 0;
    const bounds = surface.getBoundingClientRect();
    const x = (clientX - bounds.left) / bounds.width * 2 - 1;
    const y = (clientY - bounds.top) / bounds.height * 2 - 1;
    artwork.style.setProperty('--pan-x', (x * 8).toFixed(2) + 'px');
    artwork.style.setProperty('--pan-y', (y * 5).toFixed(2) + 'px');
    if (isPaper) {
      artwork.style.setProperty('--tilt-x', (-y * 7).toFixed(2) + 'deg');
      artwork.style.setProperty('--tilt-y', (x * 9).toFixed(2) + 'deg');
    }
  }
  function move(event) {
    if (event.pointerType === 'touch') return;
    clientX = event.clientX;
    clientY = event.clientY;
    if (!frame) frame = requestAnimationFrame(paintPosition);
  }
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const name of ['--pan-x', '--pan-y', '--tilt-x', '--tilt-y']) artwork.style.removeProperty(name);
  }
  function syncInput() {
    if (pointerMotion.matches) surface.addEventListener('pointermove', move);
    else {
      surface.removeEventListener('pointermove', move);
      reset();
    }
  }
  surface.addEventListener('pointerleave', reset);
  surface.addEventListener('pointercancel', reset);
  pointerMotion.addEventListener('change', syncInput);
  syncInput();
}

for (const choice of document.querySelectorAll('[name="finder"]')) {
  choice.addEventListener('change', () => {
    const recommendation = recommendations[choice.value];
    const result = document.querySelector('#finder-result');
    const link = document.querySelector('#finder-link');
    result.hidden = false;
    document.querySelector('#finder-recommendation').textContent = `I’d suggest starting with ${recommendation.toLowerCase()}.`;
    link.href = `contact.html?mode=enquiry&service=${choice.value}#enquiry`;
  });
}

document.querySelector('[data-print]')?.addEventListener('click', () => window.print());

const contactForm = document.querySelector('#contact-form');

if (contactForm) {
  initialiseContact(contactForm);
}

function initialiseContact(form) {
  const search = new URLSearchParams(location.search);
  const formView = document.querySelector('#form-view');
  const confirmation = document.querySelector('#confirmation');
  const confirmationTitle = document.querySelector('#confirmation-title');
  const formTitle = document.querySelector('#form-title');
  const formIntro = document.querySelector('#form-intro');
  const formFields = document.querySelector('#form-fields');
  const formSubmit = document.querySelector('#form-submit');
  const service = document.querySelector('#service');
  const name = document.querySelector('#name');
  const email = document.querySelector('#email');
  const message = document.querySelector('#message');
  const note = document.querySelector('#selected-note');
  const slotPicker = document.querySelector('#slot-picker');
  const slotDrawer = slotPicker.closest('.slot-drawer');
  const modeOptions = Array.from(document.querySelectorAll('[name="contact-mode"]'));
  const originalService = Object.hasOwn(recommendations, search.get('service')) ? search.get('service') : '';
  const slots = buildSampleSlots(document.querySelector('#slots'));

  function setMode(mode) {
    const booking = mode === 'book';
    modeOptions.find((option) => option.value === mode).checked = true;
    if (slotDrawer) slotDrawer.inert = !booking;
    else slotPicker.hidden = !booking;
    slotPicker.disabled = !booking;
    formTitle.textContent = booking ? 'Book a free discovery call' : 'Send an enquiry';
    formIntro.textContent = booking ? 'Try choosing a time for an introductory call with Jo.' : 'Tell me what you’d like a hand with.';
    formSubmit.firstChild.nodeValue = booking ? 'Preview booking ' : 'Preview enquiry ';
  }

  function reset() {
    form.reset();
    service.value = originalService;
    note.hidden = !originalService;
    document.querySelector('#message-details').open = false;
    setMode(modeOptions.find((option) => option.checked).value);
  }

  function showConfirmation(rows, booking) {
    const receipt = document.querySelector('#receipt');
    receipt.replaceChildren();
    for (const [label, value] of rows) {
      const row = document.createElement('div');
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = label;
      detail.textContent = value;
      row.append(term, detail);
      receipt.append(row);
    }
    formView.hidden = true;
    confirmation.hidden = false;
    confirmationTitle.textContent = booking ? 'Booking preview' : 'Enquiry preview';
    document.querySelector('#confirmation-intro').textContent = booking ? 'This is how the selected time and your details would appear.' : 'This is what Jo would see in a new enquiry.';
    document.querySelector('#confirmation-note').textContent = booking ? 'Sample slot only. No appointment or calendar invitation was created.' : 'Preview only. The enquiry stayed in this window.';
    confirmationTitle.focus();
  }

  function edit() {
    confirmation.hidden = true;
    document.querySelector('#receipt').replaceChildren();
    formView.hidden = false;
    modeOptions.find((option) => option.checked).focus();
  }

  for (const option of modeOptions) {
    option.addEventListener('change', () => {
      formView.classList.add('switch-used');
      setMode(option.value);
    });
  }
  service.addEventListener('change', () => { note.hidden = true; });
  document.querySelector('#sample').addEventListener('click', () => {
    if (!service.value) service.value = 'unsure';
    name.value ||= 'Sam Taylor';
    email.value ||= 'sam@example.com';
    message.value ||= 'I run a small business and would like a hand getting my records up to date.';
  });
  document.querySelector('#edit').addEventListener('click', edit);
  document.querySelector('#new-demo').addEventListener('click', () => {
    reset();
    edit();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const booking = !slotPicker.disabled;
    const rows = [['Service', service.selectedOptions[0].textContent]];
    if (booking) {
      const slot = slots.find((item) => item.control.checked);
      rows.push(['Time', slot.description]);
    }
    rows.push(['Name', name.value.trim()], ['Email', email.value.trim()]);
    if (message.value.trim()) rows.push(['Message', message.value.trim()]);
    showConfirmation(rows, booking);
  });

  formFields.disabled = false;
  reset();
  setMode(search.get('mode') === 'book' ? 'book' : 'enquiry');
}

function buildSampleSlots(container) {
  const zone = 'Europe/London';
  const todayParts = new Intl.DateTimeFormat('en-GB', { timeZone: zone, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts();
  const today = Object.fromEntries(todayParts.map(({ type, value }) => [type, value]));
  const nextDay = new Date(Date.UTC(Number(today.year), Number(today.month) - 1, Number(today.day)));
  const days = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });
  return ['10:30', '14:00', '11:00'].map((time) => {
    do {
      nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    } while (nextDay.getUTCDay() === 0 || nextDay.getUTCDay() === 6);
    const day = days.format(nextDay);
    const description = `${day} at ${time} (UK time)`;
    const label = document.createElement('label');
    const control = document.createElement('input');
    const dateText = document.createElement('span');
    const timeText = document.createElement('small');
    control.type = 'radio';
    control.name = 'sample-slot';
    control.value = nextDay.toISOString().slice(0, 10);
    control.required = true;
    control.setAttribute('aria-label', description);
    dateText.textContent = day;
    timeText.textContent = time;
    dateText.append(timeText);
    label.append(control, dateText);
    container.append(label);
    return { control, description };
  });
}
