class GamePlayer {
    constructor(options) {
        this.canvas = options.canvas;
        this.ctx = this.canvas.getContext('2d');
        this.gameArea = options.gameArea;
        this.instruction = options.instruction;
        this.roundEl = options.roundEl;
        this.avgEl = options.avgEl;
        this.playerId = options.playerId || 1;
        
        this.gameState = 'idle';
        this.currentRound = 0;
        this.totalRounds = 10;
        this.scores = [];
        this.dotAppearTime = 0;
        this.currentDot = null;
        this.waitingTimeout = null;
        this.animationId = null;
        this.penaltyTimeout = null;
        this.consecutivePenalties = 0;
        
        this.dotColors = [
            '#ff4444', '#44ff44', '#4444ff', '#ffff44', 
            '#ff44ff', '#44ffff', '#ff8844', '#88ff44',
            '#4488ff', '#ff4488'
        ];
        
        this.glowMultiplier = 1.5;
        this.basePadding = 60;
        this.minSize = 30;
        this.maxSize = 80;
        
        this.gameMode = 'single';
        this.onRoundComplete = options.onRoundComplete || (() => {});
        this.onGameComplete = options.onGameComplete || (() => {});
        
        this.init();
    }
    
    init() {
        this.resizeCanvas();
    }
    
    resizeCanvas() {
        if (!this.gameArea) return;
        const rect = this.gameArea.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
    }
    
    setGameMode(mode) {
        this.gameMode = mode;
    }
    
    startGame() {
        this.clearAllTimeouts();
        this.currentRound = 0;
        this.scores = [];
        this.consecutivePenalties = 0;
        this.gameState = 'idle';
        this.updateDisplay();
        this.startRound();
    }
    
    startRound() {
        this.currentRound++;
        this.gameState = 'waiting';
        
        if (this.instruction) {
            this.instruction.textContent = '准备...';
            this.instruction.style.display = 'block';
            this.instruction.style.color = '#ffaa00';
        }
        
        if (this.gameArea) {
            this.gameArea.classList.add('waiting');
        }
        
        const waitTime = 1000 + Math.random() * 2000;
        
        this.waitingTimeout = setTimeout(() => {
            this.showDot();
        }, waitTime);
    }
    
    showDot() {
        this.gameState = 'ready';
        this.resetConsecutivePenalties();
        
        if (this.instruction) {
            this.instruction.style.display = 'none';
        }
        
        const isColorMode = this.gameMode === 'color';
        const isRedDot = isColorMode && Math.random() < 0.3;
        
        const maxPossibleSize = this.maxSize * this.glowMultiplier;
        const padding = Math.max(this.basePadding, maxPossibleSize);
        
        const availableWidth = Math.max(0, this.canvas.width - 2 * padding);
        const availableHeight = Math.max(0, this.canvas.height - 2 * padding);
        
        const maxAllowedSize = Math.min(this.maxSize, Math.min(availableWidth, availableHeight));
        const actualMaxSize = Math.max(this.minSize, maxAllowedSize);
        const size = this.minSize + Math.random() * (actualMaxSize - this.minSize);
        
        const actualAvailableWidth = Math.max(0, this.canvas.width - 2 * padding - size);
        const actualAvailableHeight = Math.max(0, this.canvas.height - 2 * padding - size);
        
        const x = padding + Math.random() * actualAvailableWidth;
        const y = padding + Math.random() * actualAvailableHeight;
        
        let color;
        if (isColorMode) {
            color = isRedDot ? '#ff4444' : '#44ff44';
        } else {
            color = this.dotColors[Math.floor(Math.random() * this.dotColors.length)];
        }
        
        this.currentDot = {
            x: x + size / 2,
            y: y + size / 2,
            radius: size / 2,
            color: color,
            glowColor: color + '88',
            appearing: true,
            disappearing: false,
            scale: 0,
            targetScale: 1,
            isRedDot: isRedDot,
            isColorMode: isColorMode
        };
        
        this.dotAppearTime = performance.now();
        this.animateDot();
    }
    
    animateDot() {
        if (!this.currentDot) {
            this.animationId = null;
            return;
        }
        
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        const dot = this.currentDot;
        
        if (dot.appearing) {
            dot.scale += 0.15;
            if (dot.scale >= dot.targetScale) {
                dot.scale = dot.targetScale;
                dot.appearing = false;
            }
        }
        
        if (dot.disappearing) {
            dot.scale -= 0.15;
            if (dot.scale <= 0) {
                this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
                this.currentDot = null;
                this.animationId = null;
                this.nextRound();
                return;
            }
        }
        
        const radius = dot.radius * dot.scale;
        
        const gradient = this.ctx.createRadialGradient(
            dot.x, dot.y, radius * 0.1,
            dot.x, dot.y, radius * this.glowMultiplier
        );
        gradient.addColorStop(0, dot.color);
        gradient.addColorStop(0.5, dot.color);
        gradient.addColorStop(1, 'transparent');
        
        this.ctx.beginPath();
        this.ctx.arc(dot.x, dot.y, radius * this.glowMultiplier, 0, Math.PI * 2);
        this.ctx.fillStyle = gradient;
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.arc(dot.x, dot.y, radius, 0, Math.PI * 2);
        this.ctx.fillStyle = dot.color;
        this.ctx.fill();
        
        const highlightGradient = this.ctx.createRadialGradient(
            dot.x - radius * 0.3, dot.y - radius * 0.3, 0,
            dot.x, dot.y, radius
        );
        highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
        highlightGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
        highlightGradient.addColorStop(1, 'transparent');
        
        this.ctx.beginPath();
        this.ctx.arc(dot.x, dot.y, radius, 0, Math.PI * 2);
        this.ctx.fillStyle = highlightGradient;
        this.ctx.fill();
        
        this.animationId = requestAnimationFrame(() => this.animateDot());
    }
    
    handleClick(clientX, clientY) {
        switch (this.gameState) {
            case 'idle':
                this.startGame();
                break;
            case 'waiting':
                this.handleTooEarly();
                break;
            case 'ready':
                this.handleDotClick(clientX, clientY);
                break;
            case 'tooEarly':
            case 'cooling':
                break;
        }
    }
    
    handleDotClick(clientX, clientY) {
        if (!this.currentDot || this.currentDot.disappearing) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const clickX = clientX - rect.left;
        const clickY = clientY - rect.top;
        
        const dx = clickX - this.currentDot.x;
        const dy = clickY - this.currentDot.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const hitRadius = this.currentDot.radius * this.currentDot.scale;
        
        if (distance <= hitRadius + 10) {
            const reactionTime = Math.round(performance.now() - this.dotAppearTime);
            
            if (this.currentDot.isRedDot) {
                this.scores.push({ type: 'penalty', time: 1000, penalty: true });
                this.showClickEffect(clickX, clickY, '惩罚!', '#ff4444');
            } else {
                this.scores.push({ type: 'normal', time: reactionTime });
                this.showClickEffect(clickX, clickY, `${reactionTime} ms`, '#00ff88');
            }
            
            this.currentDot.disappearing = true;
            this.updateDisplay();
            this.onRoundComplete(this);
        }
    }
    
    handleTooEarly() {
        this.clearWaitingTimeout();
        this.consecutivePenalties++;
        
        const basePenaltyTime = 2000;
        const extraPenaltyTime = Math.min(this.consecutivePenalties - 1, 5) * 1000;
        const totalPenaltyTime = basePenaltyTime + extraPenaltyTime;
        
        this.gameState = 'tooEarly';
        
        if (this.instruction) {
            this.instruction.textContent = `太早了！等待 ${(totalPenaltyTime / 1000).toFixed(1)} 秒...`;
            this.instruction.style.color = '#ff4444';
        }
        
        this.penaltyTimeout = setTimeout(() => {
            this.gameState = 'cooling';
            
            if (this.instruction) {
                this.instruction.textContent = '准备...';
                this.instruction.style.color = '#ffaa00';
            }
            
            const coolingTime = 500 + Math.random() * 1000;
            this.penaltyTimeout = setTimeout(() => {
                this.currentRound--;
                this.startRound();
            }, coolingTime);
        }, totalPenaltyTime);
    }
    
    showClickEffect(x, y, text, color = '#00ff88') {
        if (!this.gameArea) return;
        
        const effectEl = document.createElement('div');
        effectEl.className = 'click-effect';
        effectEl.textContent = text;
        effectEl.style.left = `${x}px`;
        effectEl.style.top = `${y}px`;
        effectEl.style.position = 'absolute';
        effectEl.style.transform = 'translate(-50%, -50%)';
        effectEl.style.fontSize = '1.5rem';
        effectEl.style.fontWeight = 'bold';
        effectEl.style.color = color;
        effectEl.style.pointerEvents = 'none';
        effectEl.style.zIndex = '100';
        effectEl.style.animation = 'clickEffect 0.8s ease-out forwards';
        
        if (!document.querySelector('style[data-click-effect]')) {
            const style = document.createElement('style');
            style.setAttribute('data-click-effect', 'true');
            style.textContent = `
                @keyframes clickEffect {
                    0% { opacity: 1; transform: translate(-50%, -50%) scale(0.5); }
                    50% { opacity: 1; transform: translate(-50%, -100%) scale(1.2); }
                    100% { opacity: 0; transform: translate(-50%, -150%) scale(1); }
                }
            `;
            document.head.appendChild(style);
        }
        
        this.gameArea.appendChild(effectEl);
        
        setTimeout(() => {
            effectEl.remove();
        }, 800);
    }
    
    nextRound() {
        if (this.currentRound >= this.totalRounds) {
            this.finishGame();
        } else {
            if (this.gameArea) {
                this.gameArea.classList.add('waiting');
            }
            this.startRound();
        }
    }
    
    finishGame() {
        this.gameState = 'finished';
        
        if (this.gameArea) {
            this.gameArea.classList.remove('waiting');
        }
        
        if (this.instruction) {
            this.instruction.textContent = '完成!';
            this.instruction.style.display = 'block';
            this.instruction.style.color = '#00d4ff';
        }
        
        this.updateDisplay();
        this.onGameComplete(this);
    }
    
    calculateStats() {
        if (this.scores.length === 0) return null;
        
        const validScores = this.scores
            .filter(s => s.type === 'normal')
            .map(s => s.time);
        
        const penaltyScores = this.scores
            .filter(s => s.type === 'penalty');
        
        if (validScores.length === 0) {
            return {
                avg: 1000,
                best: null,
                worst: null,
                allScores: [...this.scores],
                sortedScores: [],
                filteredScores: [],
                penaltyCount: penaltyScores.length
            };
        }
        
        const sortedScores = [...validScores].sort((a, b) => a - b);
        
        let filteredScores;
        if (sortedScores.length <= 2) {
            filteredScores = sortedScores;
        } else {
            filteredScores = sortedScores.slice(1, -1);
        }
        
        const avg = Math.round(filteredScores.reduce((a, b) => a + b, 0) / filteredScores.length);
        const best = Math.min(...validScores);
        const worst = Math.max(...validScores);
        
        return {
            avg,
            best,
            worst,
            allScores: [...this.scores],
            sortedScores,
            filteredScores,
            penaltyCount: penaltyScores.length
        };
    }
    
    updateDisplay() {
        if (this.roundEl) {
            this.roundEl.textContent = `${this.currentRound} / ${this.totalRounds}`;
        }
        
        const stats = this.calculateStats();
        if (stats && this.avgEl) {
            this.avgEl.textContent = `${stats.avg} ms`;
        }
    }
    
    resetConsecutivePenalties() {
        this.consecutivePenalties = 0;
    }
    
    clearWaitingTimeout() {
        if (this.waitingTimeout) {
            clearTimeout(this.waitingTimeout);
            this.waitingTimeout = null;
        }
    }
    
    clearPenaltyTimeout() {
        if (this.penaltyTimeout) {
            clearTimeout(this.penaltyTimeout);
            this.penaltyTimeout = null;
        }
    }
    
    clearAnimationFrame() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }
    
    clearAllTimeouts() {
        this.clearWaitingTimeout();
        this.clearPenaltyTimeout();
        this.clearAnimationFrame();
    }
    
    reset() {
        this.clearAllTimeouts();
        if (this.ctx) {
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        }
        this.currentDot = null;
        this.consecutivePenalties = 0;
        
        if (this.gameArea) {
            this.gameArea.classList.remove('waiting');
        }
        
        if (this.instruction) {
            this.instruction.style.display = 'block';
            this.instruction.textContent = '等待开始';
            this.instruction.style.color = '#666';
        }
    }
}

class ChartRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.padding = { top: 40, right: 40, bottom: 50, left: 60 };
    }
    
    resize() {
        const rect = this.canvas.parentElement.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        this.ctx.scale(dpr, dpr);
        this.width = rect.width;
        this.height = rect.height;
    }
    
    render(scores) {
        this.resize();
        this.ctx.clearRect(0, 0, this.width, this.height);
        
        if (!scores || scores.length === 0) {
            this.ctx.fillStyle = '#666';
            this.ctx.font = '14px sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('暂无数据，无法绘制趋势图', this.width / 2, this.height / 2);
            return;
        }
        
        const reversedScores = [...scores].reverse();
        const chartWidth = this.width - this.padding.left - this.padding.right;
        const chartHeight = this.height - this.padding.top - this.padding.bottom;
        
        const times = reversedScores.map(s => s.avg_reaction_time);
        const minTime = Math.max(100, Math.min(...times) - 50);
        const maxTime = Math.max(...times) + 100;
        
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.lineWidth = 1;
        
        const yLabels = 5;
        for (let i = 0; i <= yLabels; i++) {
            const y = this.padding.top + (chartHeight / yLabels) * i;
            const value = maxTime - ((maxTime - minTime) / yLabels) * i;
            
            this.ctx.beginPath();
            this.ctx.moveTo(this.padding.left, y);
            this.ctx.lineTo(this.width - this.padding.right, y);
            this.ctx.stroke();
            
            this.ctx.fillStyle = '#888';
            this.ctx.font = '12px sans-serif';
            this.ctx.textAlign = 'right';
            this.ctx.fillText(`${Math.round(value)} ms`, this.padding.left - 10, y + 4);
        }
        
        const points = reversedScores.map((score, index) => {
            const x = this.padding.left + (chartWidth / Math.max(reversedScores.length - 1, 1)) * index;
            const y = this.padding.top + chartHeight - ((score.avg_reaction_time - minTime) / (maxTime - minTime)) * chartHeight;
            return { x, y, score };
        });
        
        this.ctx.beginPath();
        this.ctx.moveTo(points[0].x, this.padding.top + chartHeight);
        
        points.forEach((point, i) => {
            if (i === 0) {
                this.ctx.lineTo(point.x, point.y);
            } else {
                const prevPoint = points[i - 1];
                const cpx1 = prevPoint.x + (point.x - prevPoint.x) / 2;
                const cpy1 = prevPoint.y;
                const cpx2 = prevPoint.x + (point.x - prevPoint.x) / 2;
                const cpy2 = point.y;
                this.ctx.bezierCurveTo(cpx1, cpy1, cpx2, cpy2, point.x, point.y);
            }
        });
        
        this.ctx.lineTo(points[points.length - 1].x, this.padding.top + chartHeight);
        this.ctx.closePath();
        
        const gradient = this.ctx.createLinearGradient(0, this.padding.top, 0, this.padding.top + chartHeight);
        gradient.addColorStop(0, 'rgba(0, 212, 255, 0.3)');
        gradient.addColorStop(1, 'rgba(0, 212, 255, 0)');
        this.ctx.fillStyle = gradient;
        this.ctx.fill();
        
        this.ctx.beginPath();
        points.forEach((point, i) => {
            if (i === 0) {
                this.ctx.moveTo(point.x, point.y);
            } else {
                const prevPoint = points[i - 1];
                const cpx1 = prevPoint.x + (point.x - prevPoint.x) / 2;
                const cpy1 = prevPoint.y;
                const cpx2 = prevPoint.x + (point.x - prevPoint.x) / 2;
                const cpy2 = point.y;
                this.ctx.bezierCurveTo(cpx1, cpy1, cpx2, cpy2, point.x, point.y);
            }
        });
        this.ctx.strokeStyle = '#00d4ff';
        this.ctx.lineWidth = 3;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        this.ctx.stroke();
        
        points.forEach((point, i) => {
            this.ctx.beginPath();
            this.ctx.arc(point.x, point.y, 6, 0, Math.PI * 2);
            this.ctx.fillStyle = '#00d4ff';
            this.ctx.fill();
            this.ctx.strokeStyle = '#fff';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            
            if (reversedScores.length <= 10) {
                const date = new Date(point.score.created_at);
                const label = `${date.getMonth() + 1}/${date.getDate()}`;
                this.ctx.fillStyle = '#888';
                this.ctx.font = '11px sans-serif';
                this.ctx.textAlign = 'center';
                this.ctx.fillText(label, point.x, this.height - this.padding.bottom + 20);
            }
        });
        
        this.ctx.fillStyle = '#00d4ff';
        this.ctx.font = 'bold 14px sans-serif';
        this.ctx.textAlign = 'left';
        this.ctx.fillText('反应速度趋势 (ms)', this.padding.left, 20);
    }
}

class ReactionGameApp {
    constructor() {
        this.currentMode = 'single';
        this.singlePlayer = null;
        this.player1 = null;
        this.player2 = null;
        this.chartRenderer = null;
        this.historyData = [];
        
        this.init();
    }
    
    init() {
        this.setupElements();
        this.setupModeSelector();
        this.setupToggleButtons();
        this.setupGameAreas();
        this.setupButtons();
        this.loadHistory();
    }
    
    setupElements() {
        this.modeSelector = document.getElementById('modeSelector');
        this.singleModeContainer = document.getElementById('singleModeContainer');
        this.dualModeContainer = document.getElementById('dualModeContainer');
        this.resultPanel = document.getElementById('resultPanel');
        this.singleResult = document.getElementById('singleResult');
        this.dualResult = document.getElementById('dualResult');
        this.subtitle = document.getElementById('subtitle');
        this.historyList = document.getElementById('historyList');
        this.historyListContainer = document.getElementById('historyList').parentElement;
        this.chartContainer = document.getElementById('chartContainer');
    }
    
    setupModeSelector() {
        const modeCards = document.querySelectorAll('.mode-card');
        modeCards.forEach(card => {
            card.addEventListener('click', () => {
                modeCards.forEach(c => c.classList.remove('active'));
                card.classList.add('active');
                const mode = card.dataset.mode;
                this.switchMode(mode);
            });
        });
    }
    
    setupToggleButtons() {
        const toggleBtns = document.querySelectorAll('.toggle-btn');
        toggleBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                toggleBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const view = btn.dataset.view;
                this.toggleHistoryView(view);
            });
        });
    }
    
    toggleHistoryView(view) {
        if (view === 'list') {
            this.historyListContainer.style.display = 'block';
            this.chartContainer.style.display = 'none';
        } else {
            this.historyListContainer.style.display = 'none';
            this.chartContainer.style.display = 'block';
            this.renderChart();
        }
    }
    
    renderChart() {
        if (!this.chartRenderer) {
            const canvas = document.getElementById('chartCanvas');
            this.chartRenderer = new ChartRenderer(canvas);
        }
        this.chartRenderer.render(this.historyData);
    }
    
    setupGameAreas() {
        this.singlePlayer = new GamePlayer({
            canvas: document.getElementById('gameCanvas'),
            gameArea: document.getElementById('gameArea'),
            instruction: document.getElementById('instruction'),
            roundEl: document.getElementById('round'),
            avgEl: document.getElementById('average'),
            onRoundComplete: () => {},
            onGameComplete: () => this.showSingleResult()
        });
        
        const singleGameArea = document.getElementById('gameArea');
        singleGameArea.addEventListener('click', (e) => {
            if (this.currentMode === 'single' || this.currentMode === 'color') {
                this.singlePlayer.handleClick(e.clientX, e.clientY);
            }
        });
        
        this.player1 = new GamePlayer({
            canvas: document.getElementById('p1Canvas'),
            gameArea: document.getElementById('p1Area'),
            instruction: document.getElementById('p1Instruction'),
            roundEl: document.getElementById('p1Round'),
            avgEl: document.getElementById('p1Avg'),
            playerId: 1,
            onRoundComplete: () => {},
            onGameComplete: () => this.checkDualComplete()
        });
        
        this.player2 = new GamePlayer({
            canvas: document.getElementById('p2Canvas'),
            gameArea: document.getElementById('p2Area'),
            instruction: document.getElementById('p2Instruction'),
            roundEl: document.getElementById('p2Round'),
            avgEl: document.getElementById('p2Avg'),
            playerId: 2,
            onRoundComplete: () => {},
            onGameComplete: () => this.checkDualComplete()
        });
        
        document.getElementById('p1Area').addEventListener('click', (e) => {
            if (this.currentMode === 'dual') {
                this.player1.handleClick(e.clientX, e.clientY);
            }
        });
        
        document.getElementById('p2Area').addEventListener('click', (e) => {
            if (this.currentMode === 'dual') {
                this.player2.handleClick(e.clientX, e.clientY);
            }
        });
    }
    
    setupButtons() {
        document.getElementById('restartBtn').addEventListener('click', () => {
            this.restart();
        });
        
        document.getElementById('changeModeBtn').addEventListener('click', () => {
            this.resultPanel.style.display = 'none';
            this.modeSelector.style.display = 'flex';
        });
        
        document.getElementById('saveBtn').addEventListener('click', () => {
            this.saveScore();
        });
    }
    
    switchMode(mode) {
        this.currentMode = mode;
        this.singlePlayer.setGameMode(mode);
        
        if (mode === 'dual') {
            this.singleModeContainer.style.display = 'none';
            this.dualModeContainer.style.display = 'block';
            this.subtitle.textContent = '双人对战 - 左右同时开始，比谁更快';
            this.resultPanel.style.display = 'none';
        } else {
            this.singleModeContainer.style.display = 'block';
            this.dualModeContainer.style.display = 'none';
            this.resultPanel.style.display = 'none';
            
            if (mode === 'color') {
                this.subtitle.textContent = '颜色辨别 - 点击绿光，避开红光！点红光扣分';
            } else {
                this.subtitle.textContent = '测试你的反应速度！点击出现的光点';
            }
        }
        
        this.resetAllPlayers();
    }
    
    resetAllPlayers() {
        this.singlePlayer.reset();
        this.player1.reset();
        this.player2.reset();
    }
    
    checkDualComplete() {
        if (this.player1.gameState === 'finished' && this.player2.gameState === 'finished') {
            this.showDualResult();
        }
    }
    
    showSingleResult() {
        const stats = this.singlePlayer.calculateStats();
        if (!stats) return;
        
        document.getElementById('finalScore').textContent = `${stats.avg} ms`;
        
        let detailsHtml = '';
        const allScores = stats.allScores;
        
        allScores.forEach((scoreObj, index) => {
            let className = 'score-item';
            let displayText = '';
            
            if (scoreObj.penalty) {
                className += ' penalty';
                displayText = '惩罚!';
            } else {
                const score = scoreObj.time;
                const normalScores = allScores.filter(s => !s.penalty).map(s => s.time);
                
                if (normalScores.length > 0) {
                    const best = Math.min(...normalScores);
                    const worst = Math.max(...normalScores);
                    const sorted = [...normalScores].sort((a, b) => a - b);
                    const originalIndex = normalScores.indexOf(score);
                    const sortedIndex = sorted.indexOf(score);
                    
                    if (score === best && score === worst) {
                        className += ' best worst';
                    } else if (score === best) {
                        className += ' best';
                    } else if (score === worst) {
                        className += ' worst';
                    }
                    
                    if (sorted.length > 2) {
                        if (sortedIndex === 0 || sortedIndex === sorted.length - 1) {
                            className += ' removed';
                        }
                    }
                }
                displayText = `${score} ms`;
            }
            
            detailsHtml += `<span class="${className}">${displayText}</span>`;
        });
        
        document.getElementById('scoreDetails').innerHTML = detailsHtml;
        
        this.singleResult.style.display = 'block';
        this.dualResult.style.display = 'none';
        this.resultPanel.style.display = 'block';
        this.modeSelector.style.display = 'none';
        
        document.getElementById('saveBtn').disabled = false;
        document.getElementById('saveBtn').textContent = '保存成绩';
    }
    
    showDualResult() {
        const stats1 = this.player1.calculateStats();
        const stats2 = this.player2.calculateStats();
        
        document.getElementById('p1FinalScore').textContent = `${stats1.avg} ms`;
        document.getElementById('p2FinalScore').textContent = `${stats2.avg} ms`;
        
        this.renderDualScoreDetails(document.getElementById('p1ScoreDetails'), stats1);
        this.renderDualScoreDetails(document.getElementById('p2ScoreDetails'), stats2);
        
        const winnerEl = document.querySelector('.winner-text');
        if (stats1.avg < stats2.avg) {
            winnerEl.textContent = '玩家 1 获胜!';
            winnerEl.style.color = '#00d4ff';
        } else if (stats2.avg < stats1.avg) {
            winnerEl.textContent = '玩家 2 获胜!';
            winnerEl.style.color = '#ff00ff';
        } else {
            winnerEl.textContent = '平局!';
            winnerEl.style.color = '#ffff44';
        }
        
        this.singleResult.style.display = 'none';
        this.dualResult.style.display = 'flex';
        this.resultPanel.style.display = 'block';
        this.modeSelector.style.display = 'none';
    }
    
    renderDualScoreDetails(container, stats) {
        let html = '';
        stats.allScores.forEach((scoreObj, index) => {
            let className = 'score-item';
            let displayText = '';
            
            if (scoreObj.penalty) {
                className += ' penalty';
                displayText = '惩罚!';
            } else {
                displayText = `${scoreObj.time} ms`;
            }
            
            html += `<span class="${className}">${displayText}</span>`;
        });
        container.innerHTML = html;
    }
    
    restart() {
        this.resultPanel.style.display = 'none';
        
        if (this.currentMode === 'dual') {
            this.player1.reset();
            this.player2.reset();
            
            setTimeout(() => {
                this.player1.startGame();
                this.player2.startGame();
            }, 100);
        } else {
            this.singlePlayer.reset();
            setTimeout(() => {
                this.singlePlayer.startGame();
            }, 100);
        }
    }
    
    async saveScore() {
        const stats = this.singlePlayer.calculateStats();
        if (!stats) return;
        
        const playerName = document.getElementById('playerName').value.trim() || '匿名玩家';
        const saveBtn = document.getElementById('saveBtn');
        
        saveBtn.disabled = true;
        saveBtn.textContent = '保存中...';
        
        try {
            const normalScores = stats.allScores
                .filter(s => !s.penalty)
                .map(s => s.time);
            
            const response = await fetch('/api/scores', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    playerName: playerName,
                    avgTime: stats.avg,
                    individualScores: normalScores.length > 0 ? normalScores : [stats.avg]
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.showMessage('成绩保存成功！', 'success');
                saveBtn.textContent = '已保存';
                this.loadHistory();
            } else {
                throw new Error(data.message || '保存失败');
            }
        } catch (error) {
            console.error('保存成绩失败:', error);
            this.showMessage('保存失败，请稍后重试', 'error');
            saveBtn.disabled = false;
            saveBtn.textContent = '保存成绩';
        }
    }
    
    async loadHistory() {
        try {
            const response = await fetch('/api/scores');
            const data = await response.json();
            
            if (data.success && data.data.length > 0) {
                this.historyData = data.data;
                
                let html = '';
                data.data.forEach((item, index) => {
                    const date = new Date(item.created_at);
                    const formattedDate = `${date.getMonth() + 1}/${date.getDate()} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
                    
                    html += `
                        <div class="history-item">
                            <div>
                                <span class="player">${item.player_name}</span>
                                <span class="date">${formattedDate}</span>
                            </div>
                            <span class="time">${item.avg_reaction_time} ms</span>
                        </div>
                    `;
                });
                this.historyList.innerHTML = html;
            } else {
                this.historyData = [];
                this.historyList.innerHTML = '<p class="no-history">暂无历史记录</p>';
            }
        } catch (error) {
            console.error('加载历史记录失败:', error);
            this.historyList.innerHTML = '<p class="no-history">加载历史记录失败</p>';
        }
    }
    
    showMessage(text, type) {
        const messageEl = document.createElement('div');
        messageEl.className = type === 'success' ? 'success-message' : 'error-message';
        messageEl.textContent = text;
        document.body.appendChild(messageEl);
        
        setTimeout(() => {
            messageEl.style.animation = 'slideDown 0.3s ease-in reverse';
            setTimeout(() => messageEl.remove(), 300);
        }, 2000);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new ReactionGameApp();
});
