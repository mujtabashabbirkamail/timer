let timers = JSON.parse(localStorage.getItem('countdownTimers')) || [];
let selectedColor = '#FF6B6B';
let intervalIds = {};
let isPaused = {};

const timerNameInput = document.getElementById('timer-name');
const targetDateInput = document.getElementById('target-date');
const targetTimeInput = document.getElementById('target-time');
const createTimerBtn = document.getElementById('create-timer-btn');
const colorOptions = document.querySelectorAll('.color-option');
const timersContainer = document.getElementById('timers-container');
const activeTimersCount = document.getElementById('active-timers-count');
const liveHour = document.getElementById('live-hour');
const liveMinute = document.getElementById('live-minute');
const liveSecond = document.getElementById('live-second');
const currentDateTime = document.getElementById('current-date-time');
const presetButtons = document.querySelectorAll('.preset-btn');
const clearAllBtn = document.getElementById('clear-all-btn');
const completionModal = document.getElementById('completion-modal');
const closeModalBtn = document.querySelector('.close-modal');
const completedTimerName = document.getElementById('completed-timer-name');
const closeCompletionBtn = document.getElementById('close-completion-btn');

function init() {
    const today = new Date().toISOString().split('T')[0];
    targetDateInput.min = today;
    targetDateInput.value = today;
    
    updateLiveClock();
    setInterval(updateLiveClock, 1000);
    
    colorOptions.forEach(option => {
        option.addEventListener('click', function() {
            colorOptions.forEach(opt => opt.classList.remove('selected'));
            this.classList.add('selected');
            selectedColor = this.dataset.color;
        });
    });
    
    colorOptions[0].classList.add('selected');
    
    createTimerBtn.addEventListener('click', createTimer);
    clearAllBtn.addEventListener('click', clearAllTimers);
    
    closeModalBtn.addEventListener('click', closeCompletionModal);
    closeCompletionBtn.addEventListener('click', closeCompletionModal);
    
    presetButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const hours = this.dataset.hours;
            const days = this.dataset.days;
            
            if (hours) {
                setPresetHours(parseInt(hours));
            } else if (days) {
                setPresetDays(parseInt(days));
            }
        });
    });
    
    document.addEventListener('keydown', function(e) {
        if (e.code === 'Space') {
            e.preventDefault();
            const focusedTimer = document.querySelector('.timer-card:focus-within');
            if (focusedTimer) {
                const timerId = focusedTimer.dataset.id;
                togglePauseTimer(timerId);
            }
        }
        
        if (e.code === 'Delete') {
            const focusedTimer = document.querySelector('.timer-card:focus-within');
            if (focusedTimer) {
                const timerId = focusedTimer.dataset.id;
                deleteTimer(timerId);
            }
        }
        
        if (e.code === 'KeyR' && e.ctrlKey) {
            const focusedTimer = document.querySelector('.timer-card:focus-within');
            if (focusedTimer) {
                const timerId = focusedTimer.dataset.id;
                resetTimer(timerId);
            }
        }
        
        if (e.code === 'KeyC' && e.ctrlKey) {
            e.preventDefault();
            timerNameInput.focus();
        }
    });
    
    loadTimers();
}

function updateLiveClock() {
    const now = new Date();
    
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const seconds = now.getSeconds().toString().padStart(2, '0');
    
    liveHour.textContent = hours;
    liveMinute.textContent = minutes;
    liveSecond.textContent = seconds;
    
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    currentDateTime.textContent = now.toLocaleDateString('en-US', options);
}

function setPresetHours(hours) {
    const now = new Date();
    const targetDate = new Date(now.getTime() + (hours * 60 * 60 * 1000));
    
    const dateStr = targetDate.toISOString().split('T')[0];
    const timeStr = targetDate.toTimeString().split(' ')[0].substring(0, 5);
    
    targetDateInput.value = dateStr;
    targetTimeInput.value = timeStr;
    
    if (hours === 1) timerNameInput.value = "1 Hour Timer";
    else if (hours === 2) timerNameInput.value = "2 Hour Timer";
    else if (hours === 24) timerNameInput.value = "Tomorrow's Task";
    
    showMessage(`${hours} hour${hours > 1 ? 's' : ''} preset applied!`, 'success');
}

function setPresetDays(days) {
    const now = new Date();
    const targetDate = new Date(now.getTime() + (days * 24 * 60 * 60 * 1000));
    
    const dateStr = targetDate.toISOString().split('T')[0];
    const timeStr = "23:59";
    
    targetDateInput.value = dateStr;
    targetTimeInput.value = timeStr;
    
    if (days === 7) timerNameInput.value = "1 Week Countdown";
    else if (days === 30) timerNameInput.value = "1 Month Countdown";
    
    showMessage(`${days} day${days > 1 ? 's' : ''} preset applied!`, 'success');
}

function createTimer() {
    const name = timerNameInput.value.trim();
    const date = targetDateInput.value;
    const time = targetTimeInput.value;
    
    if (!name) {
        showMessage('Please enter a timer name', 'error');
        timerNameInput.focus();
        return;
    }
    
    if (!date) {
        showMessage('Please select a date', 'error');
        targetDateInput.focus();
        return;
    }
    
    const targetDateTime = new Date(`${date}T${time}`);
    const now = new Date();
    
    if (targetDateTime <= now) {
        showMessage('Please select a future date and time', 'error');
        return;
    }
    
    const timer = {
        id: Date.now(),
        name: name,
        targetDateTime: targetDateTime.toISOString(),
        color: selectedColor,
        createdAt: new Date().toISOString(),
        isPaused: false,
        originalTarget: targetDateTime.toISOString()
    };
    
    timers.push(timer);
    
    saveTimers();
    
    timerNameInput.value = '';
    
    renderTimer(timer);
    updateStats();
    
    startTimerCountdown(timer.id);
    
    showMessage(`Timer "${name}" created!`, 'success');
    
    createTimerBtn.innerHTML = '<i class="fas fa-check"></i> Created!';
    createTimerBtn.style.background = '#06D6A0';
    
    setTimeout(() => {
        createTimerBtn.innerHTML = '<i class="fas fa-plus"></i> Create Timer';
        createTimerBtn.style.background = 'linear-gradient(135deg, #FF6B6B 0%, #FF8E8E 100%)';
    }, 1500);
}

function renderTimer(timer) {
    const emptyState = document.querySelector('.empty-timers');
    if (emptyState) {
        emptyState.remove();
    }
    
    const timerElement = document.createElement('div');
    timerElement.className = 'timer-card';
    timerElement.dataset.id = timer.id;
    timerElement.style.borderLeftColor = timer.color;
    
    const targetDate = new Date(timer.targetDateTime);
    const now = new Date();
    const diff = targetDate - now;
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    const dateStr = targetDate.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
    const timeStr = targetDate.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit'
    });
    
    const totalDuration = new Date(timer.originalTarget) - new Date(timer.createdAt);
    const elapsed = now - new Date(timer.createdAt);
    const progressPercent = Math.min((elapsed / totalDuration) * 100, 100);
    
    timerElement.innerHTML = `
        <div class="timer-header">
            <div class="timer-name">${timer.name}</div>
            <div class="timer-date">${dateStr} at ${timeStr}</div>
        </div>
        
        <div class="timer-display">
            <div class="time-block">
                <div class="time-number" id="days-${timer.id}">${days}</div>
                <div class="time-label-small">DAYS</div>
            </div>
            <div class="time-block">
                <div class="time-number" id="hours-${timer.id}">${hours}</div>
                <div class="time-label-small">HOURS</div>
            </div>
            <div class="time-block">
                <div class="time-number" id="minutes-${timer.id}">${minutes}</div>
                <div class="time-label-small">MINUTES</div>
            </div>
            <div class="time-block">
                <div class="time-number" id="seconds-${timer.id}">${seconds}</div>
                <div class="time-label-small">SECONDS</div>
            </div>
        </div>
        
        <div class="progress-container">
            <div class="progress-label">
                <span>Progress</span>
                <span id="progress-percent-${timer.id}">${progressPercent.toFixed(1)}%</span>
            </div>
            <div class="progress-bar">
                <div class="progress-fill" id="progress-bar-${timer.id}" style="width: ${progressPercent}%; background: ${timer.color};"></div>
            </div>
        </div>
        
        <div class="timer-actions">
            <button class="timer-btn pause-btn" onclick="togglePauseTimer(${timer.id})" id="pause-btn-${timer.id}">
                <i class="fas fa-pause"></i> Pause
            </button>
            <button class="timer-btn reset-btn" onclick="resetTimer(${timer.id})">
                <i class="fas fa-redo"></i> Reset
            </button>
            <button class="timer-btn delete-btn" onclick="deleteTimer(${timer.id})">
                <i class="fas fa-trash"></i> Delete
            </button>
        </div>
    `;
    
    timersContainer.prepend(timerElement);
    
    timerElement.tabIndex = 0;
}

function startTimerCountdown(timerId) {
    if (intervalIds[timerId]) {
        clearInterval(intervalIds[timerId]);
    }
    
    intervalIds[timerId] = setInterval(() => {
        updateTimerDisplay(timerId);
    }, 1000);
    
    isPaused[timerId] = false;
}

function updateTimerDisplay(timerId) {
    const timer = timers.find(t => t.id === timerId);
    if (!timer || timer.isPaused) return;
    
    const targetDate = new Date(timer.targetDateTime);
    const now = new Date();
    const diff = targetDate - now;
    
    if (diff <= 0) {
        completeTimer(timerId);
        return;
    }
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    const daysEl = document.getElementById(`days-${timerId}`);
    const hoursEl = document.getElementById(`hours-${timerId}`);
    const minutesEl = document.getElementById(`minutes-${timerId}`);
    const secondsEl = document.getElementById(`seconds-${timerId}`);
    
    if (daysEl) daysEl.textContent = days.toString().padStart(2, '0');
    if (hoursEl) hoursEl.textContent = hours.toString().padStart(2, '0');
    if (minutesEl) minutesEl.textContent = minutes.toString().padStart(2, '0');
    if (secondsEl) secondsEl.textContent = seconds.toString().padStart(2, '0');
    
    const totalDuration = new Date(timer.originalTarget) - new Date(timer.createdAt);
    const elapsed = now - new Date(timer.createdAt);
    const progressPercent = Math.min((elapsed / totalDuration) * 100, 100);
    
    const progressBar = document.getElementById(`progress-bar-${timerId}`);
    const progressPercentText = document.getElementById(`progress-percent-${timerId}`);
    
    if (progressBar) {
        progressBar.style.width = `${progressPercent}%`;
        if (progressPercent > 90) {
            progressBar.style.background = '#FF6B6B';
        } else if (progressPercent > 70) {
            progressBar.style.background = '#FFD166';
        } else {
            progressBar.style.background = timer.color;
        }
    }
    
    if (progressPercentText) {
        progressPercentText.textContent = `${progressPercent.toFixed(1)}%`;
    }
}

function togglePauseTimer(timerId) {
    const timer = timers.find(t => t.id === timerId);
    if (!timer) return;
    
    timer.isPaused = !timer.isPaused;
    isPaused[timerId] = timer.isPaused;
    
    const pauseBtn = document.getElementById(`pause-btn-${timerId}`);
    if (pauseBtn) {
        if (timer.isPaused) {
            pauseBtn.innerHTML = '<i class="fas fa-play"></i> Resume';
            pauseBtn.classList.remove('pause-btn');
            pauseBtn.classList.add('play-btn');
            pauseBtn.style.background = '#06D6A0';
            
            if (intervalIds[timerId]) {
                clearInterval(intervalIds[timerId]);
            }
            
            showMessage(`Timer "${timer.name}" paused`, 'info');
        } else {
            pauseBtn.innerHTML = '<i class="fas fa-pause"></i> Pause';
            pauseBtn.classList.remove('play-btn');
            pauseBtn.classList.add('pause-btn');
            pauseBtn.style.background = '#4ECDC4';
            
            startTimerCountdown(timerId);
            
            showMessage(`Timer "${timer.name}" resumed`, 'success');
        }
    }
    
    saveTimers();
}

function resetTimer(timerId) {
    const timer = timers.find(t => t.id === timerId);
    if (!timer) return;
    
    if (confirm(`Reset timer "${timer.name}" to original time?`)) {
        timer.targetDateTime = timer.originalTarget;
        timer.isPaused = false;
        
        if (intervalIds[timerId]) {
            clearInterval(intervalIds[timerId]);
        }
        
        startTimerCountdown(timerId);
        
        updateTimerDisplay(timerId);
        
        const pauseBtn = document.getElementById(`pause-btn-${timerId}`);
        if (pauseBtn) {
            pauseBtn.innerHTML = '<i class="fas fa-pause"></i> Pause';
            pauseBtn.classList.remove('play-btn');
            pauseBtn.classList.add('pause-btn');
            pauseBtn.style.background = '#4ECDC4';
        }
        
        saveTimers();
        showMessage(`Timer "${timer.name}" reset`, 'info');
    }
}

function deleteTimer(timerId) {
    const timer = timers.find(t => t.id === timerId);
    if (!timer) return;
    
    if (confirm(`Delete timer "${timer.name}"?`)) {
        const timerElement = document.querySelector(`[data-id="${timerId}"]`);
        if (timerElement) {
            timerElement.style.transform = 'scale(0.8)';
            timerElement.style.opacity = '0';
            
            setTimeout(() => {
                const index = timers.findIndex(t => t.id === timerId);
                if (index !== -1) {
                    timers.splice(index, 1);
                }
                
                if (intervalIds[timerId]) {
                    clearInterval(intervalIds[timerId]);
                    delete intervalIds[timerId];
                }
                
                saveTimers();
                updateStats();
                
                timerElement.remove();
                
                if (timers.length === 0) {
                    showEmptyState();
                }
                
                showMessage(`Timer "${timer.name}" deleted`, 'error');
            }, 300);
        }
    }
}

function completeTimer(timerId) {
    const timerIndex = timers.findIndex(t => t.id === timerId);
    if (timerIndex === -1) return;
    
    const timer = timers[timerIndex];
    
    if (intervalIds[timerId]) {
        clearInterval(intervalIds[timerId]);
        delete intervalIds[timerId];
    }
    
    timers.splice(timerIndex, 1);
    
    saveTimers();
    
    updateStats();
    
    const timerElement = document.querySelector(`[data-id="${timerId}"]`);
    if (timerElement) {
        timerElement.remove();
    }
    
    if (timers.length === 0) {
        showEmptyState();
    }
    
    showCompletionModal(timer);
    
    if (Notification.permission === 'granted') {
        new Notification(`⏰ ${timer.name}`, {
            body: 'Time\'s up!',
            icon: 'https://cdn-icons-png.flaticon.com/512/3208/3208720.png'
        });
    }
}

function showCompletionModal(timer) {
    completedTimerName.textContent = timer.name;
    completionModal.style.display = 'flex';
    
    createConfetti();
}

function closeCompletionModal() {
    completionModal.style.display = 'none';
}

function createConfetti() {
    const confettiContainer = document.querySelector('.confetti');
    if (!confettiContainer) return;
    
    confettiContainer.innerHTML = '';
    
    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement('div');
        confetti.style.cssText = `
            position: absolute;
            width: 10px;
            height: 10px;
            background: ${['#FF6B6B', '#4ECDC4', '#FFD166', '#06D6A0', '#118AB2', '#7209B7'][Math.floor(Math.random() * 6)]};
            top: -20px;
            left: ${Math.random() * 100}%;
            border-radius: ${Math.random() > 0.5 ? '50%' : '0'};
            animation: fall ${1 + Math.random() * 2}s linear forwards;
        `;
        
        confettiContainer.appendChild(confetti);
        
        setTimeout(() => {
            confetti.remove();
        }, 3000);
    }
    
    if (!document.getElementById('confetti-style')) {
        const style = document.createElement('style');
        style.id = 'confetti-style';
        style.textContent = `
            @keyframes fall {
                to {
                    transform: translateY(100vh) rotate(${Math.random() * 360}deg);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }
}

function loadTimers() {
    timers.forEach(timer => {
        renderTimer(timer);
        startTimerCountdown(timer.id);
        
        if (timer.isPaused) {
            const pauseBtn = document.getElementById(`pause-btn-${timer.id}`);
            if (pauseBtn) {
                pauseBtn.innerHTML = '<i class="fas fa-play"></i> Resume';
                pauseBtn.classList.remove('pause-btn');
                pauseBtn.classList.add('play-btn');
                pauseBtn.style.background = '#06D6A0';
            }
        }
    });
    
    updateStats();
    
    if (timers.length === 0) {
        showEmptyState();
    }
}

function showEmptyState() {
    timersContainer.innerHTML = `
        <div class="empty-timers">
            <div class="empty-icon">
                <i class="fas fa-clock"></i>
            </div>
            <h3>No active timers</h3>
            <p>Create your first countdown timer using the form on the left!</p>
        </div>
    `;
}

function updateStats() {
    activeTimersCount.textContent = timers.length;
}

function saveTimers() {
    localStorage.setItem('countdownTimers', JSON.stringify(timers));
}

function clearAllTimers() {
    if (timers.length === 0) {
        showMessage('No timers to clear', 'info');
        return;
    }
    
    if (confirm('Clear ALL timers? This cannot be undone.')) {
        Object.keys(intervalIds).forEach(id => {
            clearInterval(intervalIds[id]);
        });
        intervalIds = {};
        
        timers = [];
        
        localStorage.removeItem('countdownTimers');
        
        timersContainer.innerHTML = '';
        updateStats();
        showEmptyState();
        
        showMessage('All timers cleared', 'error');
    }
}

function showMessage(text, type) {
    const existingMsg = document.querySelector('.message-toast');
    if (existingMsg) existingMsg.remove();
    
    const message = document.createElement('div');
    message.className = `message-toast ${type}`;
    message.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${text}</span>
    `;
    
    message.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: ${type === 'success' ? '#06D6A0' : type === 'error' ? '#FF6B6B' : '#4ECDC4'};
        color: white;
        padding: 15px 25px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        gap: 10px;
        z-index: 10000;
        animation: slideInUp 0.3s ease-out;
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
    `;
    
    document.body.appendChild(message);
    
    setTimeout(() => {
        message.style.animation = 'slideOutDown 0.3s ease-out';
        setTimeout(() => message.remove(), 300);
    }, 3000);
}

const style = document.createElement('style');
style.textContent = `
    @keyframes slideInUp {
        from { transform: translateY(100px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
    }
    
    @keyframes slideOutDown {
        from { transform: translateY(0); opacity: 1; }
        to { transform: translateY(100px); opacity: 0; }
    }
`;
document.head.appendChild(style);

if ('Notification' in window && Notification.permission === 'default') {
    setTimeout(() => {
        Notification.requestPermission();
    }, 2000);
}

document.addEventListener('DOMContentLoaded', init);