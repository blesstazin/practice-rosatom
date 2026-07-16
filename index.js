function toggleTheme() {
    const body = document.body;
    const currentTheme = body.getAttribute('data-theme');
    const themeBtnText = document.getElementById('theme-btn-text');

    if (currentTheme === 'light') {
        body.removeAttribute('data-theme');
        themeBtnText.innerText = 'Светлая тема';
    } else {
        body.setAttribute('data-theme', 'light');
        themeBtnText.innerText = 'Темная тема';
    }
}

window.addEventListener('scroll', () => {
    const themeBtn = document.querySelector('.theme-toggle-btn');
    if (window.scrollY > 100) {
        themeBtn.classList.add('floating');
    } else {
        themeBtn.classList.remove('floating');
    }
});

document.querySelectorAll('header a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const targetId = this.getAttribute('href');
        const targetElement = document.querySelector(targetId);

        if (targetElement) {
            targetElement.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

let temperature = 310.2;
let pressure = 15.7;
let power = 960;
let rodsPosition = 50;
let pumpSpeed = 50;
let highGridLoad = false;
let isCritical = false;
let isMeltdown = false;
let simulationInterval = null;

const gameContainer = document.getElementById('gameContainer');
const stopSimBtn = document.getElementById('stopSimBtn');
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');

const tempValEl = document.getElementById('tempVal');
const tempBarEl = document.getElementById('tempBar');
const tempPercentEl = document.getElementById('tempPercent');

const pressValEl = document.getElementById('pressVal');
const pressBarEl = document.getElementById('pressBar');
const pressPercentEl = document.getElementById('pressPercent');

const powerValEl = document.getElementById('powerVal');
const powerBarEl = document.getElementById('powerBar');
const powerPercentEl = document.getElementById('powerPercent');

const rodsSlider = document.getElementById('rodsSlider');
const rodsValEl = document.getElementById('rodsVal');
const pumpSlider = document.getElementById('pumpSlider');
const pumpValEl = document.getElementById('pumpVal');
const loadToggleBtn = document.getElementById('loadToggleBtn');
const logPanel = document.getElementById('logPanel');
const warningOverlay = document.getElementById('warningOverlay');
const coreGlow = document.getElementById('coreGlow');
const simOverlay = document.getElementById('simOverlay');
const overlayContent = document.getElementById('overlayContent');
const az5Btn = document.getElementById('az5Btn');

const quickGlossary = {
    "ВВЭР-1200": "Водо-водяной энергетический реактор. Самый безопасный тип реактора в мире: обычная вода под огромным давлением охлаждает систему и замедляет нейтроны.",
    "АЗ-5": "Аварийная Защита 5-й категории. Красная кнопка экстренного глушения реактора: при нажатии все поглощающие стержни за секунды падают в зону под собственным весом.",
    "МОКС-топливо": "Смешанное оксидное топливо (Mixed Oxide). Изготавливается из урана и плутония, получаемых из отработанного топлива обычных АЭС. Помогает экономить ресурсы.",
    "ГЦН": "Главный циркуляционный насос. Сверхмощное устройство, которое непрерывно прокачивает тонны воды под давлением через активную зону для съема тепла.",
    "Ловушка расплава": "Устройство в виде гигантской чаши под реактором. Если случится авария с расплавом зоны, она поймает жидкое топливо и не даст ему уйти в землю.",
    "Контейнмент": "Герметичная двойная железобетонная оболочка здания реактора. Удерживает радиацию внутри даже при аварии и защищает блок от падения самолета.",
    "ОЯТ": "Отработавшее ядерное топливо. Топливо, которое уже отработало свой ресурс в реакторе. Его извлекают, охлаждают и отправляют на хранение или переработку.",
    "СУЗ": "Система управления и защиты. Набор специальных стержней-поглотителей. Опускаешь их в реактор — реакция затухает, поднимаешь — мощность растет."
};

document.addEventListener('DOMContentLoaded', () => {
    const terms = document.querySelectorAll('.glossary-term');

    terms.forEach(el => {
        const termName = el.getAttribute('data-term');

        if (termName && quickGlossary[termName]) {
            el.setAttribute('data-tip', quickGlossary[termName]);
        } else {
            el.setAttribute('data-tip', "Определение термина находится в разработке.");
        }

        el.addEventListener('click', (e) => {
            e.stopPropagation();
        });
    });
});

function addLog(text, type = '') {
    const now = new Date();
    const timeStr = now.toTimeString().split(' ')[0];
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    entry.innerHTML = `[${timeStr}] ${text}`;
    logPanel.prepend(entry);
}

function startSimulation() {
    if (isMeltdown) {
        resetSimulator();
    }

    simOverlay.style.opacity = '0';
    simOverlay.style.pointerEvents = 'none';

    rodsSlider.removeAttribute('disabled');
    pumpSlider.removeAttribute('disabled');
    loadToggleBtn.removeAttribute('disabled');
    az5Btn.removeAttribute('disabled');
    stopSimBtn.removeAttribute('disabled');

    statusDot.className = "status-dot active";
    statusText.innerText = "АКТИВЕН";
    statusText.style.color = "var(--accent-green)";

    addLog("Запуск реактора... Инициализация систем охлаждения.", "success");

    if (!simulationInterval) {
        simulationInterval = setInterval(updatePhysics, 1000);
    }
}

function stopSimulation() {
    if (simulationInterval) {
        clearInterval(simulationInterval);
        simulationInterval = null;
    }

    resetSimulator();

    rodsSlider.setAttribute('disabled', 'true');
    pumpSlider.setAttribute('disabled', 'true');
    loadToggleBtn.setAttribute('disabled', 'true');
    az5Btn.setAttribute('disabled', 'true');
    stopSimBtn.setAttribute('disabled', 'true');

    statusDot.className = "status-dot";
    statusText.innerText = "ОЖИДАНИЕ";
    statusText.style.color = "var(--text-muted)";

    overlayContent.innerHTML = `
        <h3>СИСТЕМА ГОТОВА К ЗАПУСКУ</h3>
        <p>Инициируйте запуск главного циркуляционного контура и систем СУЗ реактора.</p>
        <button class="btn btn-start" onclick="startSimulation()">ЗАПУСТИТЬ ЭНЕРГОБЛОК</button>
    `;
    simOverlay.style.opacity = '1';
    simOverlay.style.pointerEvents = 'all';

    addLog("Симуляция принудительно завершена оператором. Параметры сброшены.", "warning");
}

function resetSimulator() {
    temperature = 310.2;
    pressure = 15.7;
    power = 960;
    rodsPosition = 50;
    pumpSpeed = 50;
    highGridLoad = false;
    isCritical = false;
    isMeltdown = false;

    rodsSlider.value = 50;
    rodsValEl.innerText = '50%';
    pumpSlider.value = 50;
    pumpValEl.innerText = '50%';
    loadToggleBtn.innerText = "СТАНДАРТНАЯ НАГРУЗКА";
    loadToggleBtn.classList.remove('active');

    gameContainer.classList.remove('critical-meltdown');

    updateUIElements();
}

function updateUIElements() {
    tempValEl.innerHTML = `${temperature.toFixed(1)}<span class="metric-unit">°C</span>`;
    const tempPct = Math.min(100, Math.max(0, (temperature / 500) * 100));
    tempPercentEl.innerText = `${tempPct.toFixed(0)}%`;
    tempBarEl.style.width = `${tempPct}%`;

    pressValEl.innerHTML = `${pressure.toFixed(2)}<span class="metric-unit">МПа</span>`;
    const pressPct = Math.min(100, Math.max(0, (pressure / 25) * 100));
    pressPercentEl.innerText = `${pressPct.toFixed(0)}%`;
    pressBarEl.style.width = `${pressPct}%`;

    powerValEl.innerHTML = `${Math.max(0, power).toFixed(0)}<span class="metric-unit">МВт</span>`;
    const powerPct = Math.min(100, Math.max(0, (power / 1200) * 100));
    powerPercentEl.innerText = `${powerPct.toFixed(0)}%`;
    powerBarEl.style.width = `${powerPct}%`;

    tempBarEl.style.backgroundColor = 'var(--accent-green)';
    pressBarEl.style.backgroundColor = 'var(--accent-green)';
    warningOverlay.style.display = 'none';
}

rodsSlider.addEventListener('input', (e) => {
    rodsPosition = parseInt(e.target.value);
    rodsValEl.innerText = `${rodsPosition}%`;
});

pumpSlider.addEventListener('input', (e) => {
    pumpSpeed = parseInt(e.target.value);
    pumpValEl.innerText = `${pumpSpeed}%`;
});

function toggleGridLoad() {
    highGridLoad = !highGridLoad;
    if (highGridLoad) {
        loadToggleBtn.innerText = "ПИКОВАЯ НАГРУЗКА";
        loadToggleBtn.classList.add('active');
        addLog("Потребление сети выросло до пиковых значений!", "warning");
    } else {
        loadToggleBtn.innerText = "СТАНДАРТНАЯ НАГРУЗКА";
        loadToggleBtn.classList.remove('active');
        addLog("Потребление сети нормализовано.", "success");
    }
}

function triggerAZ5() {
    rodsSlider.value = 100;
    rodsPosition = 100;
    rodsValEl.innerText = "100%";

    pumpSlider.value = 100;
    pumpSpeed = 100;
    pumpValEl.innerText = "100%";

    addLog("КНОПКА АЗ-5 НАЖАТА! Стержни экстренно сброшены в активную зону!", "danger");
}

function updatePhysics() {
    const heating = (100 - rodsPosition) * 0.45;
    const cooling = pumpSpeed * 0.4;
    const tempDelta = heating - cooling;
    temperature += tempDelta;

    if (temperature < 150) temperature = 150;

    const expectedPressure = (temperature / 20) + (tempDelta * 0.1);
    pressure = pressure * 0.9 + expectedPressure * 0.1;

    let targetPower = 0;
    if (temperature > 200) {
        targetPower = (temperature - 200) * 8;
        if (highGridLoad) targetPower *= 1.25;
    }
    if (targetPower > 1200) targetPower = 1200;
    power = power * 0.85 + targetPower * 0.15;

    if (temperature > 450 || pressure > 23) {
        triggerMeltdown();
        return;
    }

    tempValEl.innerHTML = `${temperature.toFixed(1)}<span class="metric-unit">°C</span>`;
    const tempPct = Math.min(100, Math.max(0, (temperature / 500) * 100));
    tempPercentEl.innerText = `${tempPct.toFixed(0)}%`;
    tempBarEl.style.width = `${tempPct}%`;

    pressValEl.innerHTML = `${pressure.toFixed(2)}<span class="metric-unit">МПа</span>`;
    const pressPct = Math.min(100, Math.max(0, (pressure / 25) * 100));
    pressPercentEl.innerText = `${pressPct.toFixed(0)}%`;
    pressBarEl.style.width = `${pressPct}%`;

    powerValEl.innerHTML = `${Math.max(0, power).toFixed(0)}<span class="metric-unit">МВт</span>`;
    const powerPct = Math.min(100, Math.max(0, (power / 1200) * 100));
    powerPercentEl.innerText = `${powerPct.toFixed(0)}%`;
    powerBarEl.style.width = `${powerPct}%`;

    const intensity = (100 - rodsPosition) / 100;
    coreGlow.style.opacity = 0.2 + intensity * 0.8;
    coreGlow.style.transform = `scale(${0.8 + intensity * 0.4})`;

    if (temperature > 360 || pressure > 18) {
        tempBarEl.style.backgroundColor = 'var(--accent-red)';
        pressBarEl.style.backgroundColor = 'var(--accent-red)';
        warningOverlay.style.display = 'block';

        statusDot.className = "status-dot danger";
        statusText.innerText = "ОПАСНОСТЬ";
        statusText.style.color = "var(--accent-red)";

        if (!isCritical) {
            addLog("КРИТИЧЕСКИЙ ПЕРЕГРЕВ! СРОЧНО НАЖМИТЕ АЗ-5!", "danger");
            isCritical = true;
        }
    } else {
        tempBarEl.style.backgroundColor = 'var(--accent-green)';
        pressBarEl.style.backgroundColor = 'var(--accent-green)';
        warningOverlay.style.display = 'none';

        statusDot.className = "status-dot active";
        statusText.innerText = "АКТИВЕН";
        statusText.style.color = "var(--accent-green)";

        isCritical = false;
    }
}

function triggerMeltdown() {
    isMeltdown = true;
    clearInterval(simulationInterval);
    simulationInterval = null;

    gameContainer.classList.add('critical-meltdown');

    addLog("КРИТИЧЕСКИЙ СБОЙ: РАЗРУШЕНИЕ АКТИВНОЙ ЗОНЫ!", "danger");

    rodsSlider.setAttribute('disabled', 'true');
    pumpSlider.setAttribute('disabled', 'true');
    loadToggleBtn.setAttribute('disabled', 'true');
    az5Btn.setAttribute('disabled', 'true');
    stopSimBtn.setAttribute('disabled', 'true');

    statusDot.className = "status-dot danger";
    statusText.innerText = "АВАРИЯ";
    statusText.style.color = "var(--accent-red)";

    overlayContent.innerHTML = `
        <h3 style="color: var(--accent-red); letter-spacing: 2px;">АВАРИЙНЫЙ ОТКАЗ / МЕЛТДАУН</h3>
        <p>Вы допустили критический перегруз физических показателей. Произошло разрушение оболочек тепловыделяющих элементов (ТВЭЛ).</p>
        <button class="btn btn-start" style="background: var(--accent-red); color: white;" onclick="startSimulation()">НАЧАТЬ ЗАНОВО</button>
    `;

    simOverlay.style.opacity = '1';
    simOverlay.style.pointerEvents = 'all';
}