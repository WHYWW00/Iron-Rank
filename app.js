'use strict';

const STORAGE_KEY = 'ironrank.progress.v1';
const RANKS = [
  { name: 'Новичок', min: 0, color: '#4B5563', glow: 'rgba(75,85,99,.25)' },
  { name: 'Бронза', min: 250, color: '#CD7F32', glow: 'rgba(205,127,50,.48)' },
  { name: 'Серебро', min: 750, color: '#C0C0C0', glow: 'rgba(192,192,192,.4)' },
  { name: 'Золото', min: 1600, color: '#FFD700', glow: 'rgba(255,215,0,.45)' },
  { name: 'Платина', min: 2800, color: '#E5E4E2', glow: 'rgba(56,189,248,.58)' },
  { name: 'Алмаз', min: 4500, color: '#00F0FF', glow: 'rgba(0,240,255,.58)' },
  { name: 'Олимпия', min: 7000, color: '#FF2A85', glow: 'rgba(255,42,133,.72)' }
];

const MUSCLES = [
  { id: 'chest', name: 'Грудь', exercises: [{ name: 'Жим лёжа', coefficient: 1.1 }, { name: 'Жим гантелей', coefficient: 1.0 }, { name: 'Сведение рук в тренажёре', coefficient: .9 }] },
  { id: 'back', name: 'Спина', exercises: [{ name: 'Тяга верхнего блока', coefficient: 1.0 }, { name: 'Горизонтальная тяга', coefficient: 1.0 }, { name: 'Тяга гантели в наклоне', coefficient: 1.05 }] },
  { id: 'shoulders', name: 'Плечи', exercises: [{ name: 'Жим вверх', coefficient: 1.1 }, { name: 'Махи в стороны', coefficient: .9 }, { name: 'Обратные махи', coefficient: .9 }] },
  { id: 'biceps', name: 'Бицепс', exercises: [{ name: 'Сгибание рук со штангой', coefficient: 1.0 }, { name: 'Сгибание рук с гантелями', coefficient: .95 }, { name: 'Молотковые сгибания', coefficient: .95 }] },
  { id: 'triceps', name: 'Трицепс', exercises: [{ name: 'Разгибание на блоке', coefficient: .9 }, { name: 'Разгибание из-за головы', coefficient: .95 }, { name: 'Жим узким хватом', coefficient: 1.1 }] },
  { id: 'forearms', name: 'Предплечья', exercises: [{ name: 'Сгибание кистей', coefficient: .85 }, { name: 'Обратное сгибание кистей', coefficient: .9 }, { name: 'Удержание веса', coefficient: .9 }] },
  { id: 'abs', name: 'Пресс', exercises: [{ name: 'Скручивания с весом', coefficient: .9 }, { name: 'Скручивания на блоке', coefficient: .95 }, { name: 'Подъём ног с отягощением', coefficient: 1.0 }] },
  { id: 'quads', name: 'Квадрицепсы', exercises: [{ name: 'Приседание', coefficient: 1.15 }, { name: 'Жим ногами', coefficient: 1.05 }, { name: 'Разгибание ног', coefficient: .9 }] },
  { id: 'hamstrings', name: 'Бицепс бедра', exercises: [{ name: 'Румынская тяга', coefficient: 1.1 }, { name: 'Сгибание ног', coefficient: .9 }, { name: 'Гиперэкстензия', coefficient: .95 }] },
  { id: 'glutes', name: 'Ягодицы', exercises: [{ name: 'Ягодичный мост', coefficient: 1.05 }, { name: 'Отведение ноги в тренажёре', coefficient: .9 }, { name: 'Приседание', coefficient: 1.1 }] },
  { id: 'calves', name: 'Икры', exercises: [{ name: 'Подъём на носки стоя', coefficient: .9 }, { name: 'Подъём на носки сидя', coefficient: .9 }, { name: 'Подъём на носки в тренажёре', coefficient: .9 }] }
];

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
let selectedMuscleId = null;
let activeMapSide = 'front';
let toastTimer = null;
let state = loadState();

function emptyState() {
  return { version: 1, createdAt: new Date().toISOString(), sets: [] };
}
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw);
    if (parsed && parsed.version === 1 && Array.isArray(parsed.sets)) {
      return { version: 1, createdAt: parsed.createdAt || new Date().toISOString(), sets: parsed.sets.filter(isValidSet) };
    }
  } catch (error) {
    console.warn('Could not load local progress:', error);
  }
  return emptyState();
}
function isValidSet(item) {
  return item && typeof item === 'object' && MUSCLES.some(m => m.id === item.muscleId) &&
    typeof item.exercise === 'string' && Number.isFinite(item.weight) && Number.isFinite(item.reps) &&
    Number.isFinite(item.xp) && Number.isFinite(item.tonnage) && typeof item.date === 'string';
}
function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    showToast('Не удалось сохранить данные в браузере');
    console.error(error);
    return false;
  }
}
function muscleById(id) { return MUSCLES.find(m => m.id === id); }
function muscleStats(id) {
  const sets = state.sets.filter(set => set.muscleId === id);
  const xp = sets.reduce((sum, set) => sum + set.xp, 0);
  const tonnage = sets.reduce((sum, set) => sum + set.tonnage, 0);
  return { xp, tonnage, sets: sets.length };
}
function rankForXp(xp) {
  let index = 0;
  for (let i = 0; i < RANKS.length; i += 1) if (xp >= RANKS[i].min) index = i;
  return index;
}
function rankProgress(xp) {
  const index = rankForXp(xp);
  if (index >= RANKS.length - 1) return { index, percent: 100, current: RANKS[index].min, next: null, remaining: 0 };
  const current = RANKS[index].min;
  const next = RANKS[index + 1].min;
  const percent = Math.max(0, Math.min(100, ((xp - current) / (next - current)) * 100));
  return { index, percent, current, next, remaining: Math.max(0, next - xp) };
}
function overallStats() {
  const indices = MUSCLES.map(m => rankForXp(muscleStats(m.id).xp));
  const average = indices.reduce((sum, value) => sum + value, 0) / indices.length;
  const roundedRank = Math.floor(average);
  const totalXp = MUSCLES.reduce((sum, m) => sum + muscleStats(m.id).xp, 0);
  const totalTonnage = state.sets.reduce((sum, set) => sum + set.tonnage, 0);
  return { average, rankIndex: roundedRank, totalXp, totalTonnage, sets: state.sets.length };
}
function fmt(value) { return numberFormat.format(value); }
function rankFillFor(muscleId) {
  const xp = muscleStats(muscleId).xp;
  const index = rankForXp(xp);
  const rank = RANKS[index];
  if (index === RANKS.length - 1) return { color: rank.color, fill: 'url(#olympiaGrad)', shadow: `drop-shadow(0 0 5px ${rank.glow}) drop-shadow(0 0 10px rgba(255,42,133,.22))` };
  const color = rank.color;
  return { color, fill: color, shadow: `drop-shadow(0 0 ${index >= 4 ? 6 : 3}px ${rank.glow})` };
}
function renderMapColors() {
  $$('.body-map .muscle').forEach(group => {
    const id = group.dataset.muscle;
    const xp = muscleStats(id).xp;
    const rank = rankForXp(xp);
    const style = rankFillFor(id);
    const gradientId = group.closest('svg').id === 'frontMap' ? 'olympiaGradFront' : 'olympiaGradBack';
    group.style.setProperty('--muscle-color', rank === 6 ? `url(#${gradientId})` : style.fill);
    group.style.filter = style.shadow;
    group.dataset.rank = String(rank);
    group.setAttribute('aria-label', `${muscleById(id).name}, ${RANKS[rank].name}, ${fmt(xp)} XP`);
    group.classList.toggle('selected', id === selectedMuscleId);
  });
}
function renderLegend() {
  $('#rankLegend').innerHTML = RANKS.map(rank => `<span class="legend-item"><i class="legend-dot" style="background:${rank.color};box-shadow:0 0 7px ${rank.glow}"></i>${rank.name}</span>`).join('');
}
function renderMuscleList() {
  $('#muscleList').innerHTML = MUSCLES.map(muscle => {
    const stats = muscleStats(muscle.id);
    const progress = rankProgress(stats.xp);
    const rank = RANKS[progress.index];
    return `<button class="muscle-row ${selectedMuscleId === muscle.id ? 'active' : ''}" data-muscle-open="${muscle.id}" aria-label="Открыть ${muscle.name}, ранг ${rank.name}">
      <i class="muscle-color" style="background:${rank.color};color:${rank.color};box-shadow:0 0 9px ${rank.glow}"></i>
      <span class="muscle-row-main"><span class="muscle-row-top"><span class="muscle-name">${muscle.name}</span><span class="muscle-rank">${rank.name}</span></span><span class="mini-track"><span style="width:${progress.percent}%;background:${rank.color}"></span></span></span>
      <span class="muscle-row-xp">${fmt(stats.xp)} XP</span>
    </button>`;
  }).join('');
}
function renderOverall() {
  const stats = overallStats();
  const rank = RANKS[stats.rankIndex];
  $('#mapOverallRank').textContent = rank.name;
  $('#mapOverallScore').textContent = `${stats.average.toFixed(1)} / 6.0`;
  $('#totalSets').textContent = String(stats.sets);
  $('#logTotalXp').textContent = fmt(stats.totalXp);
  $('#logTotalTonnage').innerHTML = `${fmt(stats.totalTonnage)} <small>кг</small>`;
  $('#profileOverallRank').textContent = rank.name;
  $('#profileOverallRank').style.color = rank.color;
  $('#profileOverallScore').textContent = `${stats.average.toFixed(1)} / 6.0`;
  $('#rankMedal').textContent = String(stats.rankIndex + 1).padStart(2, '0');
  $('#rankMedal').style.color = rank.color;
  $('#rankMedal').style.borderColor = `${rank.color}66`;
  $('#overallProgressFill').style.width = `${(stats.average / 6) * 100}%`;
  $('#overallProgressFill').style.background = rank.color;
  $('#profileXp').textContent = fmt(stats.totalXp);
  $('#profileSets').textContent = String(stats.sets);
  $('#profileTonnage').textContent = `${fmt(stats.totalTonnage)} кг`;
  $('#historyCount').textContent = `${stats.sets} ЗАПИСЕЙ`;
}
function renderHistory() {
  const sorted = [...state.sets].sort((a, b) => new Date(b.date) - new Date(a.date));
  if (!sorted.length) {
    $('#historyList').innerHTML = '<div class="history-empty"><strong>Пока нет записей</strong>Сохранённые подходы появятся здесь.</div>';
    return;
  }
  $('#historyList').innerHTML = sorted.slice(0, 80).map(set => {
    const muscle = muscleById(set.muscleId);
    const date = new Date(set.date);
    const dateText = Number.isNaN(date.getTime()) ? 'Дата неизвестна' : date.toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    return `<article class="history-item"><div class="history-main"><div class="history-title">${escapeHtml(set.exercise)}</div><div class="history-sub">${muscle.name} · ${fmt(set.weight)} кг × ${set.reps} повт. · коэф. ${Number(set.coefficient).toFixed(2)}</div></div><div><div class="history-xp">+${fmt(set.xp)} XP</div><div class="history-date">${dateText}</div></div></article>`;
  }).join('');
}
function renderProfileRanks() {
  $('#profileRanks').innerHTML = MUSCLES.map(muscle => {
    const stats = muscleStats(muscle.id);
    const rank = RANKS[rankForXp(stats.xp)];
    return `<div class="profile-rank-item"><i class="muscle-color" style="background:${rank.color};color:${rank.color};box-shadow:0 0 8px ${rank.glow}"></i><span class="profile-rank-name">${muscle.name}</span><span class="profile-rank-value">${rank.name}</span></div>`;
  }).join('');
}
function renderAll() {
  renderMapColors();
  renderLegend();
  renderMuscleList();
  renderOverall();
  renderHistory();
  renderProfileRanks();
  if (selectedMuscleId && $('#muscleSheet').classList.contains('open')) renderSheet(selectedMuscleId);
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function openMuscle(id) {
  if (!muscleById(id)) return;
  selectedMuscleId = id;
  renderAll();
  renderSheet(id);
  $('#sheetBackdrop').classList.add('open');
  $('#sheetBackdrop').setAttribute('aria-hidden', 'false');
  $('#muscleSheet').classList.add('open');
  $('#muscleSheet').setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  setTimeout(() => $('#exerciseSelect').focus({ preventScroll: true }), 250);
}
function closeSheet() {
  $('#sheetBackdrop').classList.remove('open');
  $('#sheetBackdrop').setAttribute('aria-hidden', 'true');
  $('#muscleSheet').classList.remove('open');
  $('#muscleSheet').setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  $$('.muscle').forEach(group => group.classList.remove('selected'));
}
function renderSheet(id) {
  const muscle = muscleById(id);
  if (!muscle) return;
  const stats = muscleStats(id);
  const progress = rankProgress(stats.xp);
  const rank = RANKS[progress.index];
  $('#sheetTitle').textContent = muscle.name;
  $('#sheetRank').textContent = rank.name;
  $('#sheetRank').style.color = rank.color;
  $('#sheetXp').textContent = `${fmt(stats.xp)} XP`;
  $('#sheetNext').textContent = progress.next === null ? 'Максимальный ранг' : `До ${RANKS[progress.index + 1].name}: ${fmt(progress.remaining)} XP`;
  $('#sheetProgressFill').style.width = `${progress.percent}%`;
  $('#sheetProgressFill').style.background = rank.color;
  $('#sheetProgressFill').parentElement.style.setProperty('--rank-color', rank.color);
  $('#sheetProgressLabel').textContent = `${Math.round(progress.percent)}%`;
  $('#sheetTonnage').textContent = `Тоннаж: ${fmt(stats.tonnage)} кг`;
  const currentValue = $('#exerciseSelect').value;
  $('#exerciseSelect').innerHTML = muscle.exercises.map((exercise, index) => `<option value="${index}">${exercise.name}</option>`).join('');
  if (currentValue && Number(currentValue) < muscle.exercises.length) $('#exerciseSelect').value = currentValue;
  updateXpPreview();
}
function currentExercise() {
  const muscle = muscleById(selectedMuscleId);
  if (!muscle) return null;
  return muscle.exercises[Number($('#exerciseSelect').value)] || muscle.exercises[0];
}
function getFormValues() {
  const weight = Number($('#weightInput').value);
  const reps = Number($('#repsInput').value);
  const exercise = currentExercise();
  if (!exercise || !Number.isFinite(weight) || !Number.isFinite(reps)) return null;
  return { weight, reps, exercise, xp: Math.round(weight * reps * exercise.coefficient), tonnage: weight * reps };
}
function updateXpPreview() {
  const value = getFormValues();
  const exercise = currentExercise();
  if (!exercise) return;
  $('#coefficientLabel').textContent = `× ${exercise.coefficient.toFixed(2)}`;
  $('#xpPreview').textContent = `+${value ? fmt(value.xp) : '0'} XP`;
}
function saveSet(event) {
  event.preventDefault();
  if (!selectedMuscleId) return;
  const weight = Number($('#weightInput').value);
  const reps = Number($('#repsInput').value);
  if (!Number.isFinite(weight) || weight <= 0 || weight > 1000) { showToast('Введи вес от 0,1 до 1000 кг'); $('#weightInput').focus(); return; }
  if (!Number.isInteger(reps) || reps < 1 || reps > 100) { showToast('Повторения: целое число от 1 до 100'); $('#repsInput').focus(); return; }
  const exercise = currentExercise();
  if (!exercise) return;
  const beforeXp = muscleStats(selectedMuscleId).xp;
  const oldRank = rankForXp(beforeXp);
  const xp = Math.round(weight * reps * exercise.coefficient);
  const set = {
    id: makeId(), muscleId: selectedMuscleId, exercise: exercise.name,
    weight, reps, coefficient: exercise.coefficient, xp,
    tonnage: weight * reps, date: new Date().toISOString()
  };
  state.sets.push(set);
  if (!persist()) { state.sets.pop(); return; }
  const newRank = rankForXp(muscleStats(selectedMuscleId).xp);
  renderAll();
  if (newRank > oldRank) {
    $('#rankupMuscle').textContent = muscleById(selectedMuscleId).name;
    $('#rankupNewRank').textContent = RANKS[newRank].name;
    $('#rankupOverlay').classList.add('open');
    $('#rankupOverlay').setAttribute('aria-hidden', 'false');
    closeSheet();
  } else {
    closeSheet();
    showToast(`Подход сохранён · +${fmt(xp)} XP`);
  }
}
function makeId() {
  if (window.crypto && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `set-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}
function switchTab(tab) {
  const map = { map: 'mapView', log: 'logView', profile: 'profileView' };
  if (!map[tab]) return;
  closeSheet();
  $$('.view').forEach(view => view.classList.toggle('active', view.id === map[tab]));
  $$('.nav-item').forEach(button => {
    const active = button.dataset.tab === tab;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function switchMapSide(side) {
  if (!['front', 'back'].includes(side)) return;
  activeMapSide = side;
  $('#frontMap').classList.toggle('hidden', side !== 'front');
  $('#backMap').classList.toggle('hidden', side !== 'back');
  $$('.segment').forEach(button => {
    const active = button.dataset.view === side;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}
function exportData() {
  const payload = { app: 'IRON RANK', version: 1, exportedAt: new Date().toISOString(), progress: state };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `iron-rank-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  $('#dataFeedback').textContent = 'JSON-файл подготовлен для сохранения.';
}
function importData(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onerror = () => { $('#dataFeedback').textContent = 'Не удалось прочитать файл.'; };
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      const imported = parsed.progress || parsed;
      if (!imported || imported.version !== 1 || !Array.isArray(imported.sets)) throw new Error('Unsupported structure');
      if (!imported.sets.every(isValidSet)) throw new Error('Invalid set data');
      if (!window.confirm(`Импортировать ${imported.sets.length} подходов? Текущая история будет заменена.`)) return;
      const previous = state;
      state = { version: 1, createdAt: imported.createdAt || new Date().toISOString(), sets: imported.sets };
      if (!persist()) { state = previous; return; }
      renderAll();
      $('#dataFeedback').textContent = `Импортировано записей: ${state.sets.length}.`;
      showToast('Прогресс успешно импортирован');
    } catch (error) {
      console.error(error);
      $('#dataFeedback').textContent = 'Файл не распознан. Выбери JSON-экспорт IRON RANK.';
    }
  };
  reader.readAsText(file);
}

// UI events
$$('.nav-item').forEach(button => button.addEventListener('click', () => switchTab(button.dataset.tab)));
$('#quickProfile').addEventListener('click', () => switchTab('profile'));
$('#goToMap').addEventListener('click', () => switchTab('map'));
$$('.segment').forEach(button => button.addEventListener('click', () => switchMapSide(button.dataset.view)));
$$('.body-map').forEach(svg => {
  svg.addEventListener('click', event => {
    const group = event.target.closest('.muscle');
    if (group) openMuscle(group.dataset.muscle);
  });
  svg.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const group = event.target.closest('.muscle');
    if (group) { event.preventDefault(); openMuscle(group.dataset.muscle); }
  });
});
$('#muscleList').addEventListener('click', event => {
  const button = event.target.closest('[data-muscle-open]');
  if (button) openMuscle(button.dataset.muscleOpen);
});
$('#closeSheet').addEventListener('click', closeSheet);
$('#sheetBackdrop').addEventListener('click', closeSheet);
$('#setForm').addEventListener('submit', saveSet);
['input', 'change'].forEach(eventName => {
  $('#weightInput').addEventListener(eventName, updateXpPreview);
  $('#repsInput').addEventListener(eventName, updateXpPreview);
  $('#exerciseSelect').addEventListener(eventName, updateXpPreview);
});
$('#closeRankup').addEventListener('click', () => {
  $('#rankupOverlay').classList.remove('open');
  $('#rankupOverlay').setAttribute('aria-hidden', 'true');
});
$('#rankupOverlay').addEventListener('click', event => {
  if (event.target === $('#rankupOverlay')) $('#closeRankup').click();
});
$('#exportData').addEventListener('click', exportData);
$('#importData').addEventListener('click', () => $('#importFile').click());
$('#importFile').addEventListener('change', event => {
  importData(event.target.files && event.target.files[0]);
  event.target.value = '';
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if ($('#rankupOverlay').classList.contains('open')) $('#closeRankup').click();
    else if ($('#muscleSheet').classList.contains('open')) closeSheet();
  }
});

renderAll();
switchMapSide(activeMapSide);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(error => console.warn('PWA service worker unavailable:', error)));
}
