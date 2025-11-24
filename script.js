class PomodoroTimer {
    constructor() {
        this.currentMode = 'work';
        this.timeLeft = 25 * 60; // 秒
        this.isRunning = false;
        this.interval = null;
        this.totalTime = 25 * 60;
        this.currentPlan = null;
        this.startTime = null;
        this.workCount = 0; // 工作周期计数
        
        this.initializeElements();
        this.attachEventListeners();
        this.loadSettings();
        this.loadHistory();
        this.setDefaultDate();
        this.updateDisplay();
    }

    initializeElements() {
        this.minutesEl = document.getElementById('minutes');
        this.secondsEl = document.getElementById('seconds');
        this.statusText = document.getElementById('statusText');
        this.progressBar = document.querySelector('.progress-bar');
        this.timerDisplay = document.querySelector('.timer-display');
        
        this.startBtn = document.getElementById('startBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.resetBtn = document.getElementById('resetBtn');
        
        this.modeButtons = document.querySelectorAll('.mode-btn');
        
        this.workTimeInput = document.getElementById('workTime');
        this.shortBreakTimeInput = document.getElementById('shortBreakTime');
        this.longBreakTimeInput = document.getElementById('longBreakTime');
        
        this.planNameInput = document.getElementById('planName');
        this.planDateInput = document.getElementById('planDate');
        this.planNoteInput = document.getElementById('planNote');
        this.savePlanBtn = document.getElementById('savePlanBtn');
        
        this.historyList = document.getElementById('historyList');
        this.toggleHistoryBtn = document.getElementById('toggleHistoryBtn');
    }

    attachEventListeners() {
        // 模式切换
        this.modeButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (!this.isRunning) {
                    this.switchMode(e.target.dataset.mode);
                }
            });
        });

        // 控制按钮
        this.startBtn.addEventListener('click', () => this.start());
        this.pauseBtn.addEventListener('click', () => this.pause());
        this.resetBtn.addEventListener('click', () => this.reset());

        // 设置输入
        this.workTimeInput.addEventListener('change', () => this.updateSettings());
        this.shortBreakTimeInput.addEventListener('change', () => this.updateSettings());
        this.longBreakTimeInput.addEventListener('change', () => this.updateSettings());

        // 工作计划
        this.savePlanBtn.addEventListener('click', () => this.savePlan());

        // 历史记录
        this.toggleHistoryBtn.addEventListener('click', () => this.toggleHistory());
    }

    loadSettings() {
        const savedSettings = localStorage.getItem('pomodoroSettings');
        if (savedSettings) {
            const settings = JSON.parse(savedSettings);
            this.workTimeInput.value = settings.workTime || 25;
            this.shortBreakTimeInput.value = settings.shortBreakTime || 5;
            this.longBreakTimeInput.value = settings.longBreakTime || 15;
        }
        this.updateSettings();
    }

    updateSettings() {
        const settings = {
            workTime: parseInt(this.workTimeInput.value) || 25,
            shortBreakTime: parseInt(this.shortBreakTimeInput.value) || 5,
            longBreakTime: parseInt(this.longBreakTimeInput.value) || 15
        };
        localStorage.setItem('pomodoroSettings', JSON.stringify(settings));
        
        if (!this.isRunning) {
            this.setTimeForMode(this.currentMode);
            this.updateDisplay();
        }
    }

    switchMode(mode) {
        this.currentMode = mode;
        
        // 更新按钮状态
        this.modeButtons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === mode);
        });

        // 更新进度条颜色
        this.progressBar.className = 'progress-bar ' + mode;

        this.setTimeForMode(mode);
        this.updateDisplay();
        this.updateStatus();
    }

    setTimeForMode(mode) {
        const settings = JSON.parse(localStorage.getItem('pomodoroSettings') || '{}');
        
        switch(mode) {
            case 'work':
                this.totalTime = (settings.workTime || 25) * 60;
                break;
            case 'short-break':
                this.totalTime = (settings.shortBreakTime || 5) * 60;
                break;
            case 'long-break':
                this.totalTime = (settings.longBreakTime || 15) * 60;
                break;
        }
        this.timeLeft = this.totalTime;
    }

    start() {
        if (this.timeLeft === 0) {
            this.reset();
        }
        
        this.isRunning = true;
        this.startBtn.style.display = 'none';
        this.pauseBtn.style.display = 'flex';
        this.timerDisplay.classList.add('running');
        
        if (!this.startTime) {
            this.startTime = new Date();
        }
        
        this.interval = setInterval(() => {
            this.tick();
        }, 1000);
        
        this.updateStatus();
    }

    pause() {
        this.isRunning = false;
        this.startBtn.style.display = 'flex';
        this.pauseBtn.style.display = 'none';
        this.timerDisplay.classList.remove('running');
        
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
        
        this.updateStatus();
    }

    reset() {
        this.pause();
        this.setTimeForMode(this.currentMode);
        this.updateDisplay();
        this.updateStatus();
    }

    tick() {
        if (this.timeLeft > 0) {
            this.timeLeft--;
            this.updateDisplay();
        } else {
            this.complete();
        }
    }

    complete() {
        this.pause();
        this.playNotification();
        
        // 如果是工作模式完成，保存到历史记录
        if (this.currentMode === 'work') {
            this.saveToHistory();
            this.workCount++;
        }
        
        // 自动切换到下一个模式
        if (this.currentMode === 'work') {
            // 每4个工作周期后长休息
            if (this.workCount % 4 === 0) {
                this.switchMode('long-break');
            } else {
                this.switchMode('short-break');
            }
        } else {
            this.switchMode('work');
        }
        
        // 重置开始时间
        this.startTime = null;
        
        // 显示完成通知
        this.showNotification();
    }

    updateDisplay() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        
        this.minutesEl.textContent = String(minutes).padStart(2, '0');
        this.secondsEl.textContent = String(seconds).padStart(2, '0');
        
        // 更新进度条
        const circumference = 2 * Math.PI * 45;
        const progress = (this.totalTime - this.timeLeft) / this.totalTime;
        const offset = circumference * (1 - progress);
        this.progressBar.style.strokeDashoffset = offset;
    }

    updateStatus() {
        const modeNames = {
            'work': '工作',
            'short-break': '短休息',
            'long-break': '长休息'
        };
        
        if (this.isRunning) {
            this.statusText.textContent = `正在${modeNames[this.currentMode]}中...`;
        } else if (this.timeLeft === this.totalTime) {
            this.statusText.textContent = `准备开始${modeNames[this.currentMode]}`;
        } else {
            this.statusText.textContent = `${modeNames[this.currentMode]}已暂停`;
        }
    }

    playNotification() {
        // 使用Web Audio API播放提示音
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    }

    showNotification() {
        if ('Notification' in window && Notification.permission === 'granted') {
            const modeNames = {
                'work': '工作',
                'short-break': '短休息',
                'long-break': '长休息'
            };
            
            new Notification('番茄时钟', {
                body: `${modeNames[this.currentMode]}时间到！`,
                icon: '🍅'
            });
        } else if ('Notification' in window && Notification.permission !== 'denied') {
            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    this.showNotification();
                }
            });
        }
    }

    setDefaultDate() {
        const today = new Date().toISOString().split('T')[0];
        this.planDateInput.value = today;
    }

    savePlan() {
        const planName = this.planNameInput.value.trim();
        const planDate = this.planDateInput.value;
        const planNote = this.planNoteInput.value.trim();

        if (!planName) {
            alert('请输入计划名称');
            return;
        }

        this.currentPlan = {
            name: planName,
            date: planDate,
            note: planNote,
            savedAt: new Date().toISOString()
        };

        // 保存当前计划到localStorage
        localStorage.setItem('currentPlan', JSON.stringify(this.currentPlan));

        alert('计划已保存！');
    }

    saveToHistory() {
        if (!this.currentPlan) {
            // 如果没有保存计划，使用默认值
            this.currentPlan = {
                name: '未命名计划',
                date: new Date().toISOString().split('T')[0],
                note: '',
                savedAt: new Date().toISOString()
            };
        }

        const historyItem = {
            id: Date.now().toString(),
            planName: this.currentPlan.name,
            date: this.currentPlan.date,
            note: this.currentPlan.note,
            mode: this.currentMode,
            duration: this.totalTime,
            completedAt: new Date().toISOString()
        };

        let history = this.getHistory();
        history.unshift(historyItem); // 添加到开头
        
        // 只保留最近100条记录
        if (history.length > 100) {
            history = history.slice(0, 100);
        }

        localStorage.setItem('pomodoroHistory', JSON.stringify(history));
        this.displayHistory();
    }

    getHistory() {
        const history = localStorage.getItem('pomodoroHistory');
        return history ? JSON.parse(history) : [];
    }

    displayHistory() {
        const history = this.getHistory();
        
        if (history.length === 0) {
            this.historyList.innerHTML = '<div class="history-empty">暂无历史记录</div>';
            return;
        }

        this.historyList.innerHTML = history.map(item => {
            const date = new Date(item.completedAt);
            const dateStr = date.toLocaleDateString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            });

            const durationMin = Math.floor(item.duration / 60);
            const modeNames = {
                'work': '工作',
                'short-break': '短休息',
                'long-break': '长休息'
            };

            return `
                <div class="history-item">
                    <div class="history-item-header">
                        <div class="history-item-title">${this.escapeHtml(item.planName)}</div>
                        <div class="history-item-date">${dateStr}</div>
                    </div>
                    ${item.note ? `<div class="history-item-note">${this.escapeHtml(item.note)}</div>` : ''}
                    <div class="history-item-meta">
                        <span class="history-item-mode ${item.mode}">${modeNames[item.mode]}</span>
                        <span class="history-item-duration">时长: ${durationMin}分钟</span>
                        <span class="history-item-date">日期: ${item.date}</span>
                    </div>
                    <button class="delete-btn" onclick="pomodoroTimer.deleteHistoryItem('${item.id}')">删除</button>
                </div>
            `;
        }).join('');
    }

    deleteHistoryItem(id) {
        if (confirm('确定要删除这条记录吗？')) {
            let history = this.getHistory();
            history = history.filter(item => item.id !== id);
            localStorage.setItem('pomodoroHistory', JSON.stringify(history));
            this.displayHistory();
        }
    }

    toggleHistory() {
        this.historyList.classList.toggle('collapsed');
        this.toggleHistoryBtn.textContent = this.historyList.classList.contains('collapsed') ? '▶' : '▼';
    }

    loadHistory() {
        this.displayHistory();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// 初始化应用
let pomodoroTimer;
document.addEventListener('DOMContentLoaded', () => {
    // 请求通知权限
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
    
    pomodoroTimer = new PomodoroTimer();
    
    // 加载已保存的计划
    const savedPlan = localStorage.getItem('currentPlan');
    if (savedPlan) {
        const plan = JSON.parse(savedPlan);
        pomodoroTimer.planNameInput.value = plan.name;
        pomodoroTimer.planDateInput.value = plan.date;
        pomodoroTimer.planNoteInput.value = plan.note || '';
        pomodoroTimer.currentPlan = plan;
    }
});

