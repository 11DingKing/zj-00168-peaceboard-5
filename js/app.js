const DashboardApp = {
    STORAGE_KEY: 'peaceboard_data',
    currentPeriod: 'year',
    allData: null,
    currentData: null,
    summary: null,
    carouselTimer: null,
    currentChart: 'rose',

    init() {
        this.clearOldData();
        this.initCharts();
        this.duplicateMarqueeItems();
        this.loadData();
        this.bindEvents();
        this.startTimeUpdate();
        this.startCarousel();
    },

    clearOldData() {
        localStorage.removeItem(this.STORAGE_KEY);
    },

    loadData() {
        let stored = localStorage.getItem(this.STORAGE_KEY);
        if (!stored) {
            this.allData = DataGenerator.generateAll();
            this.saveData();
        } else {
            try {
                this.allData = JSON.parse(stored);
                const generatedAt = new Date(this.allData.generatedAt);
                const now = new Date();
                const daysDiff = (now - generatedAt) / (1000 * 60 * 60 * 24);
                if (daysDiff > 7) {
                    this.allData = DataGenerator.generateAll();
                    this.saveData();
                }
            } catch (e) {
                this.allData = DataGenerator.generateAll();
                this.saveData();
            }
        }
        this.switchPeriod(this.currentPeriod);
    },

    saveData() {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.allData));
    },

    switchPeriod(period) {
        this.currentPeriod = period;
        this.currentData = this.allData[period];
        this.summary = DataGenerator.generateSummary(this.currentData);
        this.render();
    },

    initCharts() {
        ChartManager.init('roseChart');
        ChartManager.init('rankingChart');
        ChartManager.init('trendChart');
        ChartManager.init('durationChart');
    },

    bindEvents() {
        document.querySelectorAll('.time-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.time-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.switchPeriod(e.target.dataset.period);
            });
        });

        document.querySelectorAll('.switch-dot').forEach(dot => {
            dot.addEventListener('click', (e) => {
                const chart = e.target.dataset.chart;
                this.switchChart(chart);
                this.resetCarousel();
            });
        });

        document.getElementById('modalClose').addEventListener('click', () => {
            this.closeDrillModal();
        });

        document.getElementById('drillModal').addEventListener('click', (e) => {
            if (e.target.id === 'drillModal') {
                this.closeDrillModal();
            }
        });

        const rankingChart = ChartManager.get('rankingChart');
        if (rankingChart) {
            rankingChart.on('click', (params) => {
                if (params.componentType === 'series') {
                    const districtName = this.summary.districtRanking[params.dataIndex].name;
                    this.openDrillModal(districtName);
                }
            });
        }

        window.addEventListener('resize', () => {
            ChartManager.resizeAll();
        });
    },

    startTimeUpdate() {
        const updateTime = () => {
            const now = new Date();
            const y = now.getFullYear();
            const m = String(now.getMonth() + 1).padStart(2, '0');
            const d = String(now.getDate()).padStart(2, '0');
            const h = String(now.getHours()).padStart(2, '0');
            const mi = String(now.getMinutes()).padStart(2, '0');
            const s = String(now.getSeconds()).padStart(2, '0');
            const weeks = ['日', '一', '二', '三', '四', '五', '六'];
            const week = weeks[now.getDay()];
            document.getElementById('currentTime').textContent = 
                `${y}-${m}-${d} 星期${week} ${h}:${mi}:${s}`;
        };
        updateTime();
        setInterval(updateTime, 1000);
    },

    startCarousel() {
        this.carouselTimer = setInterval(() => {
            const next = this.currentChart === 'rose' ? 'ranking' : 'rose';
            this.switchChart(next);
        }, 8000);
    },

    resetCarousel() {
        if (this.carouselTimer) {
            clearInterval(this.carouselTimer);
        }
        this.startCarousel();
    },

    switchChart(chartName) {
        this.currentChart = chartName;
        
        document.getElementById('roseChart').classList.remove('active');
        document.getElementById('rankingChart').classList.remove('active');
        document.getElementById(`${chartName}Chart`).classList.add('active');
        
        document.querySelectorAll('.switch-dot').forEach(dot => {
            dot.classList.toggle('active', dot.dataset.chart === chartName);
        });
        
        if (chartName === 'rose') {
            ChartManager.get('roseChart').resize();
        } else {
            ChartManager.get('rankingChart').resize();
        }
    },

    duplicateMarqueeItems() {
        const track = document.getElementById('marqueeTrack');
        const original = track.innerHTML;
        track.innerHTML = original + original;
    },

    animateNumber(elements, targetValue, duration = 2000, decimals = 0) {
        const elementList = elements instanceof NodeList ? Array.from(elements) : [elements];
        
        elementList.forEach(element => {
            const startValue = parseFloat(element.textContent) || 0;
            const startTime = performance.now();
            const isFloat = decimals > 0;
            
            const animate = (currentTime) => {
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / duration, 1);
                const easeProgress = 1 - Math.pow(1 - progress, 3);
                const currentValue = startValue + (targetValue - startValue) * easeProgress;
                
                element.textContent = isFloat 
                    ? currentValue.toFixed(decimals) 
                    : Math.floor(currentValue).toLocaleString();
                
                if (progress < 1) {
                    requestAnimationFrame(animate);
                }
            };
            
            requestAnimationFrame(animate);
        });
    },

    render() {
        this.renderMarquee();
        this.renderRoseChart();
        this.renderRankingChart();
        this.renderTrendChart();
        this.renderDurationChart();
        this.renderCaseMarquee();
        setTimeout(() => {
            ChartManager.resizeAll();
        }, 100);
    },

    renderMarquee() {
        this.animateNumber(this.getMarqueeElements('totalCases'), this.summary.totalCases, 2500);
        this.animateNumber(this.getMarqueeElements('resolveRate'), this.summary.resolveRate, 2000, 1);
        this.animateNumber(this.getMarqueeElements('crossDept'), this.summary.crossDept, 2000);
        this.animateNumber(this.getMarqueeElements('satisfaction'), this.summary.satisfaction, 2000, 1);
    },

    getMarqueeElements(className) {
        return document.querySelectorAll(`.marquee-${className}`);
    },

    renderRoseChart() {
        const chart = ChartManager.get('roseChart');
        if (chart) {
            chart.setOption(ChartManager.getRoseOption(this.summary.typeTotal), true);
        }
    },

    renderRankingChart() {
        const chart = ChartManager.get('rankingChart');
        if (chart) {
            chart.setOption(ChartManager.getRankingOption(this.summary.districtRanking), true);
        }
    },

    renderTrendChart() {
        const chart = ChartManager.get('trendChart');
        if (chart) {
            chart.setOption(ChartManager.getTrendOption(this.summary.monthTotal), true);
        }
    },

    renderDurationChart() {
        const chart = ChartManager.get('durationChart');
        if (chart) {
            chart.setOption(ChartManager.getDurationOption(this.summary.durationTotal), true);
        }
    },

    renderCaseMarquee() {
        const track = document.getElementById('caseTrack');
        const cases = this.allData.cases;
        
        let html = '';
        cases.forEach(c => {
            html += `
                <div class="case-item">
                    <span class="case-tag">${c.district}</span>
                    <span class="case-tag">${c.type}</span>
                    <span class="case-text">${c.text}</span>
                    <span class="case-result">✓ ${c.result}</span>
                </div>
            `;
        });
        
        track.innerHTML = html + html;
    },

    openDrillModal(districtName) {
        const districtData = this.currentData.districts.find(d => d.name === districtName);
        if (!districtData) return;

        document.getElementById('modalTitle').textContent = `${districtName} - 纠纷化解明细`;
        
        this.animateNumber(document.getElementById('summaryTotal'), districtData.total, 1500);
        this.animateNumber(document.getElementById('summaryResolved'), districtData.resolved, 1500);
        this.animateNumber(document.getElementById('summaryRate'), districtData.resolveRate, 1200, 1);
        this.animateNumber(document.getElementById('summaryDuration'), districtData.avgDuration, 1200, 1);

        setTimeout(() => {
            const typeChart = ChartManager.init('drillTypeChart');
            const trendChart = ChartManager.init('drillTrendChart');
            
            if (typeChart) {
                typeChart.setOption(ChartManager.getDrillTypeOption(districtData.typeStats), true);
            }
            if (trendChart) {
                trendChart.setOption(ChartManager.getDrillTrendOption(districtData.monthStats), true);
            }
        }, 100);

        this.renderCaseList(districtData.cases);
        
        document.getElementById('drillModal').classList.add('active');
    },

    closeDrillModal() {
        document.getElementById('drillModal').classList.remove('active');
        
        if (ChartManager.get('drillTypeChart')) {
            ChartManager.get('drillTypeChart').dispose();
            delete ChartManager.charts['drillTypeChart'];
        }
        if (ChartManager.get('drillTrendChart')) {
            ChartManager.get('drillTrendChart').dispose();
            delete ChartManager.charts['drillTrendChart'];
        }
    },

    renderCaseList(cases) {
        const listBody = document.getElementById('listBody');
        const recentCases = cases.slice(0, 20);
        
        let html = '';
        recentCases.forEach(c => {
            const statusClass = c.status === '已化解' ? 'status-resolved' 
                : c.status === '处理中' ? 'status-processing' : 'status-pending';
            
            html += `
                <div class="list-row">
                    <span>${c.id}</span>
                    <span>${c.type}</span>
                    <span>${c.acceptDate}</span>
                    <span>${c.finishDate}</span>
                    <span class="${statusClass}">${c.status}</span>
                    <span>${c.person}</span>
                </div>
            `;
        });
        
        listBody.innerHTML = html;
    },

    regenerateData() {
        this.allData = DataGenerator.generateAll();
        this.saveData();
        this.switchPeriod(this.currentPeriod);
    }
};

document.addEventListener('DOMContentLoaded', () => {
    DashboardApp.init();
});