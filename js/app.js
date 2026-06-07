const ChartGroups = {
  left: {
    charts: ["rose", "ranking"],
    container: ".main-left",
    current: "rose",
  },
  right: {
    charts: ["duration", "resolution"],
    container: ".main-right",
    current: "duration",
  },
};

const InteractionManager = {
  carouselTimer: null,
  carouselInterval: 8000,

  switchChart(groupName, chartName) {
    const group = ChartGroups[groupName];
    if (!group) return;

    group.current = chartName;

    group.charts.forEach((name) => {
      const el = document.getElementById(`${name}Chart`);
      if (el) {
        el.classList.toggle("active", name === chartName);
      }
    });

    document.querySelectorAll(`${group.container} .switch-dot`).forEach((dot) => {
      dot.classList.toggle("active", dot.dataset.chart === chartName);
    });

    DashboardApp.renderChart(chartName);

    setTimeout(() => {
      ChartManager.safeResize(`${chartName}Chart`);
    }, 50);
  },

  getNextChart(groupName) {
    const group = ChartGroups[groupName];
    if (!group) return null;
    const currentIndex = group.charts.indexOf(group.current);
    const nextIndex = (currentIndex + 1) % group.charts.length;
    return group.charts[nextIndex];
  },

  startCarousel() {
    this.stopCarousel();
    this.carouselTimer = setInterval(() => {
      try {
        const leftNext = this.getNextChart("left");
        const rightNext = this.getNextChart("right");
        if (leftNext) this.switchChart("left", leftNext);
        if (rightNext) this.switchChart("right", rightNext);
      } catch (err) {
        console.error("轮播切换失败:", err);
      }
    }, this.carouselInterval);
  },

  stopCarousel() {
    if (this.carouselTimer) {
      clearInterval(this.carouselTimer);
      this.carouselTimer = null;
    }
  },

  resetCarousel() {
    this.stopCarousel();
    this.startCarousel();
  },

  bindSwitchEvents() {
    Object.keys(ChartGroups).forEach((groupName) => {
      const group = ChartGroups[groupName];
      document.querySelectorAll(`${group.container} .switch-dot`).forEach((dot) => {
        dot.addEventListener("click", (e) => {
          try {
            const chart = e.target.dataset.chart;
            this.switchChart(groupName, chart);
            this.resetCarousel();
          } catch (err) {
            console.error(`${groupName}图表切换按钮点击事件失败:`, err);
          }
        });
      });
    });
  },
};

const DrillModalManager = {
  init() {
    const modalClose = document.getElementById("modalClose");
    if (modalClose) {
      modalClose.addEventListener("click", () => this.close());
    }

    const drillModal = document.getElementById("drillModal");
    if (drillModal) {
      drillModal.addEventListener("click", (e) => {
        if (e.target.id === "drillModal") this.close();
      });
    }
  },

  open(districtName) {
    try {
      if (!DashboardApp.currentData || !DashboardApp.currentData.districts) return;

      const districtData = DashboardApp.currentData.districts.find(
        (d) => d.name === districtName,
      );
      if (!districtData) return;

      const modalTitle = document.getElementById("modalTitle");
      if (modalTitle) {
        modalTitle.textContent = `${districtName} - 纠纷化解明细`;
      }

      DashboardApp.animateNumber(
        document.getElementById("summaryTotal"),
        districtData.total || 0,
        1500,
      );
      DashboardApp.animateNumber(
        document.getElementById("summaryResolved"),
        districtData.resolved || 0,
        1500,
      );
      DashboardApp.animateNumber(
        document.getElementById("summaryRate"),
        districtData.resolveRate || 0,
        1200,
        1,
      );
      DashboardApp.animateNumber(
        document.getElementById("summaryDuration"),
        districtData.avgDuration || 0,
        1200,
        1,
      );

      setTimeout(() => {
        try {
          ChartRegistry.render("drillType", districtData.typeStats, "drillTypeChart");
          ChartRegistry.render("drillTrend", districtData.monthStats, "drillTrendChart");
        } catch (err) {
          console.error("初始化下钻图表失败:", err);
        }
      }, 100);

      this.renderCaseList(districtData.cases);

      const drillModal = document.getElementById("drillModal");
      if (drillModal) {
        drillModal.classList.add("active");
      }
    } catch (e) {
      console.error("打开下钻弹窗失败:", e);
    }
  },

  close() {
    try {
      const drillModal = document.getElementById("drillModal");
      if (drillModal) {
        drillModal.classList.remove("active");
      }

      ChartManager.dispose("drillTypeChart");
      ChartManager.dispose("drillTrendChart");
    } catch (e) {
      console.error("关闭下钻弹窗失败:", e);
    }
  },

  renderCaseList(cases) {
    try {
      const listBody = document.getElementById("listBody");
      if (!listBody) return;

      const safeCases = Array.isArray(cases) ? cases : [];
      const recentCases = safeCases.slice(0, 20);

      let html = "";
      recentCases.forEach((c) => {
        if (!c) return;
        const statusClass =
          c.status === "已化解"
            ? "status-resolved"
            : c.status === "处理中"
              ? "status-processing"
              : "status-pending";

        html += `
                <div class="list-row">
                    <span>${c.id || ""}</span>
                    <span>${c.type || ""}</span>
                    <span>${c.acceptDate || ""}</span>
                    <span>${c.finishDate || ""}</span>
                    <span class="${statusClass}">${c.status || ""}</span>
                    <span>${c.person || ""}</span>
                </div>
            `;
      });

      listBody.innerHTML = html;
    } catch (e) {
      console.error("渲染案例列表失败:", e);
    }
  },
};

const DashboardApp = {
  STORAGE_KEY: "peaceboard_data",
  currentPeriod: "year",
  currentDistrict: "all",
  allData: null,
  currentData: null,
  summary: null,
  initAttempts: 0,
  maxInitAttempts: 50,

  init() {
    this.waitForEChartsAndInit();
  },

  waitForEChartsAndInit() {
    if (typeof echarts !== "undefined") {
      this.proceedWithInit();
      return;
    }

    this.initAttempts++;
    if (this.initAttempts < this.maxInitAttempts) {
      setTimeout(() => this.waitForEChartsAndInit(), 100);
    } else {
      console.warn("ECharts 加载超时，尝试继续初始化（图表可能无法显示）");
      this.proceedWithInit();
    }
  },

  proceedWithInit() {
    try {
      this.initCharts();
      this.duplicateMarqueeItems();
      this.populateDistrictSelect();
      this.loadData();
      this.bindEvents();
      this.startTimeUpdate();
      InteractionManager.startCarousel();
      console.log("大屏初始化完成");
    } catch (e) {
      console.error("大屏初始化失败:", e);
      this.fallbackInit();
    }
  },

  fallbackInit() {
    try {
      this.startTimeUpdate();
      this.renderFallbackMessage();
    } catch (e2) {
      console.error("降级初始化也失败:", e2);
    }
  },

  renderFallbackMessage() {
    const containers = document.querySelectorAll(".chart-container");
    containers.forEach((c) => {
      c.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#6b8db3;font-size:14px;">数据加载中...</div>';
    });
  },

  clearOldData() {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch (e) {
      console.warn("清空本地存储失败:", e);
    }
  },

  loadData() {
    try {
      let stored = null;
      try {
        stored = localStorage.getItem(this.STORAGE_KEY);
      } catch (e) {
        console.warn("读取本地存储失败，将生成新数据:", e);
      }

      if (!stored) {
        this.allData = DataGenerator.generateAll();
        this.saveData();
      } else {
        try {
          this.allData = JSON.parse(stored);
          const generatedAt = new Date(this.allData.generatedAt);
          const now = new Date();
          const daysDiff = (now - generatedAt) / (1000 * 60 * 60 * 24);
          if (daysDiff > 7 || !this.allData.year || !this.allData.month) {
            this.allData = DataGenerator.generateAll();
            this.saveData();
          }
        } catch (e) {
          console.warn("解析存储数据失败，重新生成:", e);
          this.allData = DataGenerator.generateAll();
          this.saveData();
        }
      }

      if (!this.allData) {
        this.allData = DataGenerator.generateAll();
      }

      this.populateDistrictSelect();
      this.switchPeriod(this.currentPeriod);
    } catch (e) {
      console.error("数据加载完全失败，使用紧急数据:", e);
      try {
        this.allData = DataGenerator.generateAll();
        this.switchPeriod(this.currentPeriod);
      } catch (e2) {
        console.error("紧急数据生成也失败:", e2);
      }
    }
  },

  saveData() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.allData));
    } catch (e) {
      console.warn("保存数据到本地存储失败:", e);
    }
  },

  switchPeriod(period) {
    try {
      this.currentPeriod = period;
      if (!this.allData || !this.allData[period]) {
        console.warn(`没有找到 ${period} 数据，尝试重新生成`);
        this.allData = DataGenerator.generateAll();
      }
      this.currentData = this.allData[period];
      this.updateSummary();
      this.render();
    } catch (e) {
      console.error("切换周期失败:", e);
    }
  },

  switchDistrict(district) {
    try {
      this.currentDistrict = district;
      this.updateSummary();
      this.render();
    } catch (e) {
      console.error("切换区县失败:", e);
    }
  },

  updateSummary() {
    try {
      if (!this.currentData) return;
      if (this.currentDistrict === "all") {
        this.summary = DataGenerator.generateSummary(this.currentData);
      } else {
        this.summary = DataGenerator.generateSummaryForDistrict(
          this.currentData,
          this.currentDistrict,
        );
      }
    } catch (e) {
      console.error("更新汇总数据失败:", e);
    }
  },

  populateDistrictSelect() {
    try {
      const select = document.getElementById("districtSelect");
      if (!select) return;

      const currentValue = select.value;
      select.innerHTML = '<option value="all">全市</option>';

      DataGenerator.districts.forEach((district) => {
        const option = document.createElement("option");
        option.value = district;
        option.textContent = district;
        select.appendChild(option);
      });

      select.value = currentValue || "all";
    } catch (e) {
      console.error("填充区县下拉框失败:", e);
    }
  },

  initCharts() {
    try {
      const allChartIds = [
        ...ChartGroups.left.charts.map((c) => `${c}Chart`),
        "trendChart",
        ...ChartGroups.right.charts.map((c) => `${c}Chart`),
      ];
      allChartIds.forEach((id) => ChartManager.init(id));
    } catch (e) {
      console.error("初始化图表失败:", e);
    }
  },

  bindEvents() {
    try {
      const districtSelect = document.getElementById("districtSelect");
      if (districtSelect) {
        districtSelect.addEventListener("change", (e) => {
          try {
            this.switchDistrict(e.target.value);
          } catch (err) {
            console.error("区县切换事件失败:", err);
          }
        });
      }

      document.querySelectorAll(".time-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          try {
            document
              .querySelectorAll(".time-btn")
              .forEach((b) => b.classList.remove("active"));
            e.target.classList.add("active");
            this.switchPeriod(e.target.dataset.period);
          } catch (err) {
            console.error("时间切换按钮点击事件失败:", err);
          }
        });
      });

      InteractionManager.bindSwitchEvents();
      DrillModalManager.init();

      const rankingChart = ChartManager.get("rankingChart");
      if (rankingChart) {
        rankingChart.on("click", (params) => {
          try {
            if (
              params.componentType === "series" &&
              this.summary &&
              this.summary.districtRanking
            ) {
              const districtData =
                this.summary.districtRanking[params.dataIndex];
              if (districtData) {
                DrillModalManager.open(districtData.name);
              }
            }
          } catch (err) {
            console.error("排行榜点击事件失败:", err);
          }
        });
      }

      let windowResizeTimer = null;
      window.addEventListener("resize", () => {
        try {
          if (windowResizeTimer) {
            clearTimeout(windowResizeTimer);
          }
          windowResizeTimer = setTimeout(() => {
            ChartManager.resizeAll();
            windowResizeTimer = null;
          }, 100);
        } catch (err) {
          console.warn("窗口大小调整失败:", err);
        }
      });
    } catch (e) {
      console.error("绑定事件失败:", e);
    }
  },

  startTimeUpdate() {
    const updateTime = () => {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, "0");
      const d = String(now.getDate()).padStart(2, "0");
      const h = String(now.getHours()).padStart(2, "0");
      const mi = String(now.getMinutes()).padStart(2, "0");
      const s = String(now.getSeconds()).padStart(2, "0");
      const weeks = ["日", "一", "二", "三", "四", "五", "六"];
      const week = weeks[now.getDay()];
      document.getElementById("currentTime").textContent =
        `${y}-${m}-${d} 星期${week} ${h}:${mi}:${s}`;
    };
    updateTime();
    setInterval(updateTime, 1000);
  },

  duplicateMarqueeItems() {
    try {
      const track = document.getElementById("marqueeTrack");
      if (track) {
        const original = track.innerHTML;
        track.innerHTML = original + original;
      }
    } catch (e) {
      console.error("复制跑马灯元素失败:", e);
    }
  },

  animateNumber(elements, targetValue, duration = 2000, decimals = 0) {
    try {
      const safeTarget = isNaN(targetValue) ? 0 : targetValue;
      const elementList =
        elements instanceof NodeList
          ? Array.from(elements)
          : elements
            ? [elements]
            : [];

      elementList.forEach((element) => {
        if (!element) return;
        const startValue = parseFloat(element.textContent) || 0;
        const startTime = performance.now();
        const isFloat = decimals > 0;

        const animate = (currentTime) => {
          try {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easeProgress = 1 - Math.pow(1 - progress, 3);
            const currentValue =
              startValue + (safeTarget - startValue) * easeProgress;

            element.textContent = isFloat
              ? currentValue.toFixed(decimals)
              : Math.floor(currentValue).toLocaleString();

            if (progress < 1) {
              requestAnimationFrame(animate);
            }
          } catch (err) {
            console.warn("数字动画失败:", err);
            element.textContent = isFloat
              ? safeTarget.toFixed(decimals)
              : Math.floor(safeTarget).toLocaleString();
          }
        };

        requestAnimationFrame(animate);
      });
    } catch (e) {
      console.error("数字动画初始化失败:", e);
    }
  },

  renderChart(chartKey) {
    try {
      if (!this.summary) return;
      const def = ChartRegistry.get(chartKey);
      if (!def) return;
      const dataKey = def.dataKey;
      const data = dataKey ? this.summary[dataKey] : this.summary;
      ChartRegistry.render(chartKey, data);
    } catch (e) {
      console.error(`渲染图表 ${chartKey} 失败:`, e);
    }
  },

  renderAllCharts() {
    const allKeys = [
      ...ChartGroups.left.charts,
      "trend",
      ...ChartGroups.right.charts,
    ];
    allKeys.forEach((key) => this.renderChart(key));
  },

  render() {
    try {
      if (!this.summary) {
        console.warn("没有汇总数据，跳过渲染");
        return;
      }
      this.renderMarquee();
      this.renderAllCharts();
      this.renderCaseMarquee();

      const activeCharts = [
        `${ChartGroups.left.current}Chart`,
        "trendChart",
        `${ChartGroups.right.current}Chart`,
      ];

      requestAnimationFrame(() => {
        activeCharts.forEach((id) => {
          ChartManager.safeResize(id);
        });
        setTimeout(() => {
          ChartManager.resizeAll();
        }, 100);
      });
    } catch (e) {
      console.error("渲染失败:", e);
    }
  },

  renderMarquee() {
    try {
      if (!this.summary) return;
      this.animateNumber(
        this.getMarqueeElements("totalCases"),
        this.summary.totalCases || 0,
        2500,
      );
      this.animateNumber(
        this.getMarqueeElements("resolveRate"),
        this.summary.resolveRate || 0,
        2000,
        1,
      );
      this.animateNumber(
        this.getMarqueeElements("crossDept"),
        this.summary.crossDept || 0,
        2000,
      );
      this.animateNumber(
        this.getMarqueeElements("satisfaction"),
        this.summary.satisfaction || 0,
        2000,
        1,
      );
    } catch (e) {
      console.error("渲染跑马灯失败:", e);
    }
  },

  getMarqueeElements(className) {
    try {
      return document.querySelectorAll(`.marquee-${className}`);
    } catch (e) {
      return [];
    }
  },

  renderCaseMarquee() {
    try {
      const track = document.getElementById("caseTrack");
      if (!track) return;
      const cases = (this.allData && this.allData.cases) || [];

      let html = "";
      cases.forEach((c) => {
        if (c) {
          html += `
                <div class="case-item">
                    <span class="case-tag">${c.district || ""}</span>
                    <span class="case-tag">${c.type || ""}</span>
                    <span class="case-text">${c.text || ""}</span>
                    <span class="case-result">✓ ${c.result || ""}</span>
                </div>
            `;
        }
      });

      track.innerHTML = html + html;
    } catch (e) {
      console.error("渲染案例轮播失败:", e);
    }
  },

  regenerateData() {
    try {
      this.allData = DataGenerator.generateAll();
      this.saveData();
      this.switchPeriod(this.currentPeriod);
    } catch (e) {
      console.error("重新生成数据失败:", e);
    }
  },

  renderRoseChart() {
    this.renderChart("rose");
  },
  renderRankingChart() {
    this.renderChart("ranking");
  },
  renderTrendChart() {
    this.renderChart("trend");
  },
  renderDurationChart() {
    this.renderChart("duration");
  },
  renderResolutionChart() {
    this.renderChart("resolution");
  },

  switchLeftChart(chartName) {
    InteractionManager.switchChart("left", chartName);
  },
  switchRightChart(chartName) {
    InteractionManager.switchChart("right", chartName);
  },
  startCarousel() {
    InteractionManager.startCarousel();
  },
  resetCarousel() {
    InteractionManager.resetCarousel();
  },
  openDrillModal(districtName) {
    DrillModalManager.open(districtName);
  },
  closeDrillModal() {
    DrillModalManager.close();
  },
  renderCaseList(cases) {
    DrillModalManager.renderCaseList(cases);
  },
};

document.addEventListener("DOMContentLoaded", () => {
  DashboardApp.init();
});
