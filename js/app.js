const DashboardApp = {
  STORAGE_KEY: "peaceboard_data",
  currentPeriod: "year",
  currentDistrict: "all",
  allData: null,
  currentData: null,
  summary: null,
  carouselTimer: null,
  currentChart: "rose",
  currentBottomChart: "duration",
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
      this.startCarousel();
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
      ChartManager.init("roseChart");
      ChartManager.init("rankingChart");
      ChartManager.init("trendChart");
      ChartManager.init("durationChart");
      ChartManager.init("resolutionChart");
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

      document.querySelectorAll(".main-left .switch-dot").forEach((dot) => {
        dot.addEventListener("click", (e) => {
          try {
            const chart = e.target.dataset.chart;
            this.switchLeftChart(chart);
            this.resetCarousel();
          } catch (err) {
            console.error("左侧图表切换按钮点击事件失败:", err);
          }
        });
      });

      document.querySelectorAll(".main-right .switch-dot").forEach((dot) => {
        dot.addEventListener("click", (e) => {
          try {
            const chart = e.target.dataset.chart;
            this.switchRightChart(chart);
            this.resetCarousel();
          } catch (err) {
            console.error("右侧图表切换按钮点击事件失败:", err);
          }
        });
      });

      const modalClose = document.getElementById("modalClose");
      if (modalClose) {
        modalClose.addEventListener("click", () => {
          this.closeDrillModal();
        });
      }

      const drillModal = document.getElementById("drillModal");
      if (drillModal) {
        drillModal.addEventListener("click", (e) => {
          if (e.target.id === "drillModal") {
            this.closeDrillModal();
          }
        });
      }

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
                this.openDrillModal(districtData.name);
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

  startCarousel() {
    try {
      if (this.carouselTimer) {
        clearInterval(this.carouselTimer);
      }
      this.carouselTimer = setInterval(() => {
        try {
          const leftNext = this.currentChart === "rose" ? "ranking" : "rose";
          const rightNext =
            this.currentBottomChart === "duration" ? "resolution" : "duration";
          this.switchLeftChart(leftNext);
          this.switchRightChart(rightNext);
        } catch (err) {
          console.error("轮播切换失败:", err);
        }
      }, 8000);
    } catch (e) {
      console.error("启动轮播失败:", e);
    }
  },

  resetCarousel() {
    try {
      if (this.carouselTimer) {
        clearInterval(this.carouselTimer);
        this.carouselTimer = null;
      }
      this.startCarousel();
    } catch (e) {
      console.error("重置轮播失败:", e);
    }
  },

  switchLeftChart(chartName) {
    try {
      this.currentChart = chartName;

      const roseChart = document.getElementById("roseChart");
      const rankingChart = document.getElementById("rankingChart");
      const targetChart = document.getElementById(`${chartName}Chart`);

      if (roseChart) roseChart.classList.remove("active");
      if (rankingChart) rankingChart.classList.remove("active");
      if (targetChart) targetChart.classList.add("active");

      document.querySelectorAll(".main-left .switch-dot").forEach((dot) => {
        dot.classList.toggle("active", dot.dataset.chart === chartName);
      });

      const chartId = `${chartName}Chart`;
      if (chartName === "rose") {
        this.renderRoseChart();
      } else if (chartName === "ranking") {
        this.renderRankingChart();
      }

      setTimeout(() => {
        ChartManager.safeResize(chartId);
      }, 50);
    } catch (e) {
      console.error("切换左侧图表失败:", e);
    }
  },

  switchRightChart(chartName) {
    try {
      this.currentBottomChart = chartName;

      const durationChart = document.getElementById("durationChart");
      const resolutionChart = document.getElementById("resolutionChart");
      const targetChart = document.getElementById(`${chartName}Chart`);

      if (durationChart) durationChart.classList.remove("active");
      if (resolutionChart) resolutionChart.classList.remove("active");
      if (targetChart) targetChart.classList.add("active");

      document.querySelectorAll(".main-right .switch-dot").forEach((dot) => {
        dot.classList.toggle("active", dot.dataset.chart === chartName);
      });

      const chartId = `${chartName}Chart`;
      if (chartName === "duration") {
        this.renderDurationChart();
      } else if (chartName === "resolution") {
        this.renderResolutionChart();
      }

      setTimeout(() => {
        ChartManager.safeResize(chartId);
      }, 50);
    } catch (e) {
      console.error("切换右侧图表失败:", e);
    }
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

  render() {
    try {
      if (!this.summary) {
        console.warn("没有汇总数据，跳过渲染");
        return;
      }
      this.renderMarquee();
      this.renderRoseChart();
      this.renderRankingChart();
      this.renderTrendChart();
      this.renderDurationChart();
      this.renderResolutionChart();
      this.renderCaseMarquee();

      const activeCharts = [
        `${this.currentChart}Chart`,
        "trendChart",
        `${this.currentBottomChart}Chart`,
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

  renderRoseChart() {
    try {
      if (!this.summary) return;
      const chart = ChartManager.get("roseChart");
      const option = ChartManager.getRoseOption(this.summary.typeTotal);
      ChartManager.setOption(chart, option, true);
    } catch (e) {
      console.error("渲染玫瑰图失败:", e);
    }
  },

  renderRankingChart() {
    try {
      if (!this.summary) return;
      const chart = ChartManager.get("rankingChart");
      const option = ChartManager.getRankingOption(
        this.summary.districtRanking,
      );
      ChartManager.setOption(chart, option, true);
    } catch (e) {
      console.error("渲染排行榜失败:", e);
    }
  },

  renderTrendChart() {
    try {
      if (!this.summary) return;
      const chart = ChartManager.get("trendChart");
      const option = ChartManager.getTrendOption(this.summary.monthTotal);
      ChartManager.setOption(chart, option, true);
    } catch (e) {
      console.error("渲染趋势图失败:", e);
    }
  },

  renderDurationChart() {
    try {
      if (!this.summary) return;
      const chart = ChartManager.get("durationChart");
      const option = ChartManager.getDurationOption(this.summary.durationTotal);
      ChartManager.setOption(chart, option, true);
    } catch (e) {
      console.error("渲染时长图失败:", e);
    }
  },

  renderResolutionChart() {
    try {
      if (!this.summary) return;
      const chart = ChartManager.get("resolutionChart");
      const option = ChartManager.getResolutionOption(
        this.summary.resolutionTotal,
      );
      ChartManager.setOption(chart, option, true);
    } catch (e) {
      console.error("渲染化解力量效能图失败:", e);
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

  openDrillModal(districtName) {
    try {
      if (!this.currentData || !this.currentData.districts) return;

      const districtData = this.currentData.districts.find(
        (d) => d.name === districtName,
      );
      if (!districtData) return;

      const modalTitle = document.getElementById("modalTitle");
      if (modalTitle) {
        modalTitle.textContent = `${districtName} - 纠纷化解明细`;
      }

      this.animateNumber(
        document.getElementById("summaryTotal"),
        districtData.total || 0,
        1500,
      );
      this.animateNumber(
        document.getElementById("summaryResolved"),
        districtData.resolved || 0,
        1500,
      );
      this.animateNumber(
        document.getElementById("summaryRate"),
        districtData.resolveRate || 0,
        1200,
        1,
      );
      this.animateNumber(
        document.getElementById("summaryDuration"),
        districtData.avgDuration || 0,
        1200,
        1,
      );

      setTimeout(() => {
        try {
          const typeChart = ChartManager.init("drillTypeChart");
          const trendChart = ChartManager.init("drillTrendChart");

          if (typeChart) {
            ChartManager.setOption(
              typeChart,
              ChartManager.getDrillTypeOption(districtData.typeStats),
              true,
            );
          }
          if (trendChart) {
            ChartManager.setOption(
              trendChart,
              ChartManager.getDrillTrendOption(districtData.monthStats),
              true,
            );
          }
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

  closeDrillModal() {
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

  regenerateData() {
    try {
      this.allData = DataGenerator.generateAll();
      this.saveData();
      this.switchPeriod(this.currentPeriod);
    } catch (e) {
      console.error("重新生成数据失败:", e);
    }
  },
};

document.addEventListener("DOMContentLoaded", () => {
  DashboardApp.init();
});
