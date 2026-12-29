'use strict';

/* 1. SETTINGS AND SAVED DATA
   All jobs live in one list called "jobs". Every change updates the list,
   saves it, then draws the page again. */

const STORAGE_KEY = 'graduate-job-tracker';
const STAGES = {
  saved: 'Saved', applied: 'Applied', test: 'Tests',
  interview: 'Interview', offer: 'Offer', closed: 'Closed'
};
const FIELDS = ['company', 'role', 'stage', 'applied', 'next', 'due', 'place', 'link', 'notes'];
const FOLLOW_UP_DAYS = 14;

const $ = id => document.getElementById(id);
const form = $('job-form');

let jobs = [];
let stageFilter = '';    // '' means the All section
let editingId = null;    // null means the form is adding a new job
let undoJobs = null;     // the list as it was before the last delete
let toastTimer;

function loadJobs() {
  try {
    return cleanJobs(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'));
  } catch {
    showToast('Your saved jobs could not be opened.');
    return [];
  }
}

// Try to save first. The list on screen only changes if saving worked.
function saveJobs(newJobs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newJobs));
  } catch {
    showToast('That did not save. Your browser storage may be full or turned off.');
    return false;
  }
  jobs = newJobs;
  drawPage();
  return true;
}

// Keep only the fields we expect. This protects us from a damaged backup file.
function cleanJobs(list) {
  if (!Array.isArray(list)) throw new Error('Not a list of jobs');
  return list
    .filter(item => item && item.company && item.role)
    .map(item => {
      const job = { id: String(item.id || newId()) };
      for (const field of FIELDS) job[field] = String(item[field] ?? '');
      if (!Object.hasOwn(STAGES, job.stage)) job.stage = 'saved';
      if (!parseDate(job.due)) job.due = '';
      if (!parseDate(job.applied)) job.applied = '';
      // "ticks" remembers finished help steps, such as "saved-read".
      job.ticks = Array.isArray(item.ticks) ? item.ticks.filter(tick => typeof tick === 'string').slice(0, 100) : [];
      return job;
    });
}

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

/* 2. DATES
   Dates are saved as text such as "2026-12-28". */

function parseDate(text) {
  const parts = /^(\d{4})-(\d\d)-(\d\d)$/.exec(text || '');
  return parts ? new Date(+parts[1], parts[2] - 1, +parts[3]) : null;
}

function todayText() {
  const now = new Date();
  const two = number => String(number).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

// 0 is today, 3 is in three days, -2 is two days ago, null is no date.
function daysAway(text) {
  const date = parseDate(text);
  return date ? Math.round((date - parseDate(todayText())) / 86400000) : null;
}

function shortDate(text) {
  return parseDate(text).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function needsFollowUp(job) {
  const days = daysAway(job.applied);
  return job.stage === 'applied' && !job.due && days !== null && days <= -FOLLOW_UP_DAYS;
}

// Decide what the coloured date box should say.
function describeDate(job) {
  const days = daysAway(job.due);
  if (job.stage === 'closed') return { title: 'Closed', detail: '', look: '' };
  if (needsFollowUp(job)) return { title: 'Follow up', detail: `Applied ${-daysAway(job.applied)} days ago`, look: 'soon' };
  if (days === null) return { title: 'No date', detail: '', look: '' };
  if (days < 0) return { title: `${-days} day${days === -1 ? '' : 's'} late`, detail: shortDate(job.due), look: 'late' };
  if (days === 0) return { title: 'Today', detail: shortDate(job.due), look: 'soon' };
  if (days === 1) return { title: 'Tomorrow', detail: shortDate(job.due), look: 'soon' };
  return { title: `In ${days} days`, detail: shortDate(job.due), look: days <= 7 ? 'soon' : '' };
}

/* 3. DRAWING THE PAGE
   We use textContent for anything a person typed, never innerHTML.
   That way typed text can never run as code. */

function drawPage() {
  const open = jobs.filter(job => job.stage !== 'closed');
  const due = open.filter(job => daysAway(job.due) !== null && daysAway(job.due) <= 7).length;

  $('headline').textContent = !jobs.length ? 'Your applications'
    : due ? `${due} ${due === 1 ? 'thing needs' : 'things need'} doing this week`
    : 'Nothing due this week';

  $('search').hidden = $('closed-button').hidden = !jobs.length;
  $('closed-button').textContent = `Closed (${jobs.length - open.length})`;
  $('closed-button').setAttribute('aria-pressed', stageFilter === 'closed');
  $('steps').classList.toggle('filtered', stageFilter !== '');
  $('all-button').querySelector('strong').textContent = jobs.length;
  $('all-button').setAttribute('aria-pressed', stageFilter === '');
  $('progress').textContent = progressText();

  for (const button of $('steps').children) {
    const stage = button.dataset.stage;
    button.querySelector('strong').textContent = jobs.filter(job => job.stage === stage).length;
    button.setAttribute('aria-pressed', stageFilter === stage);
  }
  moveClimber();
  drawList();
}

function progressText() {
  if (!jobs.length) return 'Every offer starts with one saved advert.';
  const count = (...stages) => jobs.filter(job => stages.includes(job.stage)).length;
  const offers = count('offer');
  const interviews = count('interview');
  if (offers) return `You have ${offers} offer${offers === 1 ? '' : 's'}. Well done!`;
  if (interviews) return `${interviews} interview${interviews === 1 ? '' : 's'} in progress. Good luck!`;
  if (count('test')) return 'You’re through to the tests. Keep going!';
  if (count('applied')) return 'Applications are out there. Keep going!';
  if (count('saved')) return 'Pick one saved job and apply when you’re ready.';
  return 'Ready for the next one? Add another job.';
}

// Stand the climber on the furthest stage that has a job in it.
function moveClimber() {
  const steps = [...$('steps').children];
  const furthest = steps.filter(step => jobs.some(job => job.stage === step.dataset.stage)).pop() || steps[0];
  if (furthest.querySelector('.climber')) return;
  const climber = $('steps').querySelector('.climber')
    || $('climber-template').content.firstElementChild.cloneNode(true);
  furthest.append(climber);
}

function drawList() {
  const search = $('search').value.trim().toLowerCase();
  const visible = jobs
    .filter(job => !stageFilter || job.stage === stageFilter)
    .filter(job => `${job.company} ${job.role} ${job.place} ${job.next} ${job.notes}`.toLowerCase().includes(search))
    .sort((a, b) => sortNumber(a) - sortNumber(b) || a.company.localeCompare(b.company));

  $('job-list').replaceChildren(...visible.map(makeRow));
  $('message').hidden = visible.length > 0;
  $('message-title').textContent = jobs.length ? 'No jobs here' : 'Add the first job you’re interested in';
  $('message-text').textContent = jobs.length
    ? 'Clear the search, or press All jobs to see everything.'
    : 'Start with one advert you’ve already seen. Put in its closing date and it will move up the list as the date gets near.';
}

// Late jobs first, then the nearest dates, then no date, then closed jobs.
function sortNumber(job) {
  if (job.stage === 'closed') return 999999;
  return daysAway(job.due) ?? (needsFollowUp(job) ? 0 : 99999);
}

function makeRow(job) {
  const row = $('job-template').content.firstElementChild.cloneNode(true);
  const find = selector => row.querySelector(selector);
  const date = describeDate(job);

  row.dataset.stage = job.stage;
  find('.badge').textContent = initials(job.company);
  if (date.look) find('.when').classList.add(date.look);
  find('.when strong').textContent = date.title;
  find('.when small').textContent = date.detail;
  find('h2').textContent = job.role;
  find('.company').textContent = job.place ? `${job.company}, ${job.place}` : job.company;
  find('.next').textContent = job.next ? `Next: ${job.next}` : '';
  find('.notes').textContent = job.notes;

  // Only real web links are clickable.
  if (/^https?:\/\//i.test(job.link)) find('.advert').href = job.link;
  else find('.advert').remove();

  const guide = GUIDES[job.stage];
  const done = doneSteps(job, job.stage);
  find('.help').textContent = done ? `${guide.button}: ${done} of ${guide.steps.length} done` : guide.button;
  find('.help').setAttribute('aria-label', `Help for ${job.role} at ${job.company}: ${find('.help').textContent}`);
  find('.help').addEventListener('click', () => openHelp(job.stage, job.id));

  const menu = find('.stage');
  fillStages(menu);
  menu.value = job.stage;
  menu.dataset.stage = job.stage;
  menu.setAttribute('aria-label', `Stage for ${job.role} at ${job.company}`);
  menu.addEventListener('change', () => changeStage(job.id, menu.value));

  find('.edit').setAttribute('aria-label', `Edit ${job.role} at ${job.company}`);
  find('.edit').addEventListener('click', () => openForm(job));
  return row;
}

// "Example Bank" becomes "EB".
function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(word => [...word][0]).join('').toUpperCase();
}

function fillStages(menu) {
  menu.replaceChildren(...Object.entries(STAGES).map(([value, name]) => new Option(name, value)));
}

function showToast(text, canUndo = false) {
  clearTimeout(toastTimer);
  $('toast-text').textContent = text;
  $('undo-button').hidden = !canUndo;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, canUndo ? 10000 : 5000);
}

/* 4. ADDING, EDITING AND DELETING */

// "isNew" lets us open the form filled in with a job that isn't saved yet.
function openForm(job, isNew = !job) {
  editingId = isNew ? null : job.id;
  form.reset();
  if (job) for (const field of FIELDS) form.elements[field].value = job[field] || '';
  $('dialog-title').textContent = isNew ? 'Add a job' : 'Edit job';
  $('delete-button').hidden = isNew;
  if (!$('job-dialog').open) $('job-dialog').showModal();
}

// Moving a job to Applied fills in today's date if there isn't one yet.
function withAppliedDate(job) {
  return job.stage === 'applied' && !job.applied ? { ...job, applied: todayText() } : job;
}

function submitForm(event) {
  event.preventDefault();
  const existing = jobs.find(item => item.id === editingId);
  const job = { id: editingId || newId(), ticks: existing ? existing.ticks : [] };
  for (const field of FIELDS) job[field] = form.elements[field].value.trim();
  if (!job.company || !job.role) return showToast('Add a company and a role.');
  if (job.link && !/^[a-z][a-z\d+.-]*:/i.test(job.link)) job.link = `https://${job.link}`;

  const others = jobs.filter(item => item.id !== job.id);
  const oldStage = jobs.find(item => item.id === job.id)?.stage;
  if (!saveJobs([...others, withAppliedDate(job)])) return;
  $('job-dialog').close();
  cheer(oldStage, job.stage);
}

function changeStage(id, stage) {
  const oldStage = jobs.find(job => job.id === id).stage;
  const saved = saveJobs(jobs.map(job => job.id === id ? withAppliedDate({ ...job, stage }) : job));
  if (saved) cheer(oldStage, stage);
  else drawPage();
}

// A short message when a job moves forward, with confetti for an offer.
function cheer(oldStage, newStage) {
  if (oldStage === newStage) return;
  const messages = {
    applied: 'Application sent. Nice work!',
    interview: 'You got an interview. Good luck!',
    offer: 'You got an offer. Congratulations!'
  };
  if (messages[newStage]) showToast(messages[newStage]);
  if (newStage === 'offer') throwConfetti();
}

function throwConfetti() {
  // Respect people who have asked their device for less movement.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colours = ['#8fa0ff', '#4fc1c6', '#a5dc86', '#f7e463', '#ff8d5c', '#ffffff'];
  const box = document.createElement('div');
  box.className = 'confetti';
  for (let i = 0; i < 70; i++) {
    const piece = document.createElement('i');
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colours[i % colours.length];
    piece.style.animationDelay = `${Math.random() * 0.6}s`;
    box.append(piece);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 3500);
}

function deleteJob() {
  const before = jobs;
  if (!saveJobs(jobs.filter(job => job.id !== editingId))) return;
  undoJobs = before;
  $('job-dialog').close();
  showToast('Job deleted', true);
}

/* 5. COPY, BACKUP AND RESTORE */

async function copyJobs() {
  // A leading ' stops a spreadsheet treating typed text as a formula.
  const cell = text => {
    const oneLine = text.replace(/[\t\r\n]+/g, ' ');
    return /^[=+\-@]/.test(oneLine) ? `'${oneLine}` : oneLine;
  };
  const headings = ['Company', 'Role', 'Stage', 'Applied', 'Next step', 'Due', 'Location', 'Link', 'Notes'];
  const rows = jobs.map(job => FIELDS.map(field => cell(field === 'stage' ? STAGES[job.stage] : job[field])));
  try {
    await navigator.clipboard.writeText([headings, ...rows].map(row => row.join('\t')).join('\n'));
    showToast('Copied. Paste it into Excel or Google Sheets.');
  } catch {
    showToast('Your browser blocked the copy.');
  }
}

function saveBackup() {
  const file = new Blob([JSON.stringify(jobs, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = `job-tracker-backup-${todayText()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function restoreBackup() {
  const file = $('restore-file').files[0];
  $('restore-file').value = '';
  if (!file) return;
  try {
    const restored = cleanJobs(JSON.parse(await file.text()));
    const restoredIds = new Set(restored.map(job => job.id));
    // Jobs that aren't in the backup are kept.
    const all = [...jobs.filter(job => !restoredIds.has(job.id)), ...restored];
    if (saveJobs(all)) showToast(`${restored.length} job${restored.length === 1 ? '' : 's'} restored.`);
  } catch {
    showToast('That file is not a job tracker backup.');
  }
}

/* 6. JOBS SENT FROM OTHER WEBSITES
   The bookmark button in capture.js opens this app with the job's details
   after "#add=" in the address. Nothing is saved until the person presses Save. */

function receiveJob() {
  if (!location.hash.startsWith('#add=')) return;
  const text = location.hash.slice(5);
  history.replaceState(null, '', location.pathname);   // tidy the address

  let sent;
  try { sent = JSON.parse(decodeURIComponent(text)); } catch { return; }
  if (!sent || typeof sent !== 'object') return;

  // Turn codes such as &amp; back into normal characters, as plain text only.
  const plain = value => new DOMParser()
    .parseFromString(String(value || '').slice(0, 600), 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
  const link = /^https?:\/\//i.test(sent.link) ? String(sent.link).slice(0, 600) : '';

  const already = link && jobs.find(job => job.link === link);
  if (already) {
    openForm(already);
    return showToast('You’ve already saved this job.');
  }
  const due = parseDate(sent.due) ? sent.due : '';
  openForm({
    company: plain(sent.company).slice(0, 120), role: plain(sent.role).slice(0, 160),
    place: plain(sent.place).slice(0, 120), link, due, stage: 'saved',
    next: due ? 'Submit application' : ''
  }, true);
}

function setUpCapture() {
  const address = location.origin + location.pathname;
  const code = `javascript:${encodeURIComponent(`(${readJobPage})(${JSON.stringify(address)})`)}`;
  $('capture-link').href = code;
  $('capture-link').addEventListener('click', event => {
    event.preventDefault();
    showToast('Drag this button to your bookmarks bar.');
  });
  $('capture-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code);
      $('capture-copy').textContent = 'Copied';
    } catch {
      $('capture-copy').textContent = 'Copy was blocked';
    }
  });
  $('capture-button').addEventListener('click', () => $('capture-dialog').showModal());
  $('capture-close').addEventListener('click', () => $('capture-dialog').close());
}

/* 7. HELP WITH EACH STEP
   The advice itself is in help.js. This part shows it and saves the ticks. */

let helpStage = 'saved';
let helpJobId = null;       // null means general help, not for one job
let questionNumber = 0;

function doneSteps(job, stage) {
  return GUIDES[stage].steps.filter(([id]) => job.ticks.includes(`${stage}-${id}`)).length;
}

function openHelp(stage, jobId = null) {
  helpStage = stage;
  helpJobId = jobId;
  questionNumber = 0;
  drawHelp();
  if (!$('help-dialog').open) $('help-dialog').showModal();
  $('help-dialog').scrollTop = 0;
}

function drawHelp() {
  const guide = GUIDES[helpStage];
  const job = jobs.find(item => item.id === helpJobId);

  $('help-topic').value = helpStage;
  $('help-title').textContent = guide.title;
  $('help-job').textContent = job ? `For ${job.role} at ${job.company}` : '';
  $('help-intro').textContent = guide.intro;
  $('help-steps').replaceChildren(...guide.steps.map(([id, text]) => makeStep(`${helpStage}-${id}`, text, job)));
  drawHelpProgress();

  $('help-practice').hidden = !guide.questions;
  if (guide.questions) drawQuestion();

  $('help-email').hidden = !guide.email;
  if (guide.email) $('help-email-text').value = guide.email(job ? job.role : '[job title]', job ? job.company : '[company]');
  $('email-button').textContent = 'Copy email';

  $('help-links').replaceChildren(...guide.links.map(([name, source, address]) => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = address;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = name;
    item.append(link, ` (${source})`);
    return item;
  }));
}

// With a job, each step has a tick box. In general help it is a plain list.
function makeStep(tick, text, job) {
  const item = document.createElement('li');
  if (!job) {
    item.textContent = text;
    return item;
  }
  const label = document.createElement('label');
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = job.ticks.includes(tick);
  box.addEventListener('change', () => {
    const saved = saveJobs(jobs.map(other => other.id !== job.id ? other : {
      ...other, ticks: box.checked ? [...other.ticks, tick] : other.ticks.filter(old => old !== tick)
    }));
    if (!saved) box.checked = !box.checked;
    drawHelpProgress();
  });
  label.append(box, text);
  item.append(label);
  return item;
}

function drawHelpProgress() {
  const job = jobs.find(item => item.id === helpJobId);
  const total = GUIDES[helpStage].steps.length;
  const done = job ? doneSteps(job, helpStage) : 0;
  $('help-progress').textContent = !job ? 'Open help from a job to tick these off.'
    : done === total ? 'All done. You’re ready!' : `${done} of ${total} done`;
}

function drawQuestion() {
  const guide = GUIDES[helpStage];
  const [question, hint] = guide.questions[questionNumber % guide.questions.length];
  $('help-question-title').textContent = guide.questionTitle;
  $('help-question').textContent = question;
  $('help-hint').textContent = hint;
  $('help-hint').hidden = true;
  $('hint-button').hidden = false;
}

function setUpHelp() {
  $('help-topic').replaceChildren(...Object.entries(GUIDES).map(([stage, guide]) => new Option(guide.button, stage)));
  $('help-topic').addEventListener('change', () => openHelp($('help-topic').value, helpJobId));
  $('help-button').addEventListener('click', () => openHelp(GUIDES[stageFilter] ? stageFilter : 'saved'));
  $('help-close').addEventListener('click', () => $('help-dialog').close());
  $('hint-button').addEventListener('click', () => { $('help-hint').hidden = false; $('hint-button').hidden = true; });
  $('question-button').addEventListener('click', () => { questionNumber++; drawQuestion(); });
  $('email-button').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('help-email-text').value);
      $('email-button').textContent = 'Copied';
    } catch {
      $('email-button').textContent = 'Copy was blocked';
    }
  });
}

/* 8. THE SKY
   The sky follows the clock on the person's device. We don't ask where they
   are, so sunrise and sunset are estimates based on the UK's seasons. */

function skyAt(now) {
  const yearStart = new Date(now.getFullYear(), 0, 1);
  const dayOfYear = (now - yearStart) / 86400000;
  const clockChange = (yearStart.getTimezoneOffset() - now.getTimezoneOffset()) / 60;   // 1 in summer time
  const midday = 12.1 + clockChange;
  const halfDay = 6.1 - 2.2 * Math.cos(2 * Math.PI * (dayOfYear + 10) / 365);   // short in winter, long in summer
  const sunrise = midday - halfDay;
  const sunset = midday + halfDay;
  const hour = now.getHours() + now.getMinutes() / 60;

  let sky = 'day';
  if (hour < sunrise - 0.75 || hour > sunset + 0.75) sky = 'night';
  else if (hour < sunrise + 1) sky = 'sunrise';
  else if (hour > sunset - 1) sky = 'sunset';

  // 0 is sunrise, 0.5 is midday and 1 is sunset.
  const progress = Math.min(1, Math.max(0, (hour - sunrise) / (sunset - sunrise)));
  if (sky === 'night') return { sky, x: 70, y: 175 };
  return { sky, x: 45 + 40 * progress, y: 95 + 65 * Math.sin(Math.PI * progress) };
}

function drawSky() {
  const { sky, x, y } = skyAt(new Date());
  const header = document.querySelector('header');
  header.dataset.sky = sky;
  header.style.setProperty('--sun-x', `${x}%`);
  header.style.setProperty('--sun-y', `${y}px`);
}

/* 9. START THE APP */

for (const stage of Object.keys(STAGES).filter(name => name !== 'closed')) {
  const button = document.createElement('button');
  button.dataset.stage = stage;
  button.append(document.createElement('strong'), document.createElement('span'));
  button.lastChild.textContent = STAGES[stage];
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => { stageFilter = stageFilter === stage ? '' : stage; drawPage(); });
  $('steps').append(button);
}
$('steps').lastChild.append($('flag-template').content.firstElementChild.cloneNode(true));
fillStages(form.elements.stage);

$('add-button').addEventListener('click', () => openForm(null));
$('cancel-button').addEventListener('click', () => $('job-dialog').close());
$('delete-button').addEventListener('click', deleteJob);
form.addEventListener('submit', submitForm);
$('search').addEventListener('input', drawList);
$('all-button').addEventListener('click', () => { stageFilter = ''; drawPage(); });
$('closed-button').addEventListener('click', () => { stageFilter = stageFilter === 'closed' ? '' : 'closed'; drawPage(); });
$('undo-button').addEventListener('click', () => { if (undoJobs && saveJobs(undoJobs)) { undoJobs = null; $('toast').hidden = true; } });
$('copy-button').addEventListener('click', copyJobs);
$('backup-button').addEventListener('click', saveBackup);
$('restore-button').addEventListener('click', () => $('restore-file').click());
$('restore-file').addEventListener('change', restoreBackup);

// If the app is open in two tabs, keep them the same.
window.addEventListener('storage', event => { if (event.key === STORAGE_KEY) { jobs = loadJobs(); drawPage(); } });

drawSky();
setInterval(drawSky, 60000);   // check again every minute
document.addEventListener('visibilitychange', drawSky);

jobs = loadJobs();
drawPage();
setUpCapture();
setUpHelp();
receiveJob();
window.addEventListener('hashchange', receiveJob);

// The service worker keeps a copy of the app so it opens without internet.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
