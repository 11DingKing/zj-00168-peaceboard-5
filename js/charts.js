const Theme = {
  colors: {
    primary: "#ff923c",
    primaryLight: "#ffb37a",
    primaryDark: "#e67e22",
    blue: "#4da6ff",
    green: "#52c41a",
    cyan: "#13c2c2",
    purple: "#9254de",
    red: "#ff4d4f",
    text: "#ffffff",
    textSecondary: "#a8c5e8",
    textMuted: "#6b8db3",
    bgTooltip: "rgba(13, 32, 61, 0.95)",
    bgPanel: "rgba(10, 22, 40, 0.8)",
    splitLine: "rgba(255, 255, 255, 0.05)",
    axisLine: "rgba(255, 146, 60, 0.3)",
    shadowPrimary: "rgba(255, 146, 60, 0.5)",
    shadowPrimaryLight: "rgba(255, 146, 60, 0.6)",
  },

  typeColors: ["#ff923c", "#4da6ff", "#52c41a", "#13c2c2", "#9254de"],

  durationColors: [
    ["#52c41a", "#237804"],
    ["#13c2c2", "#08979c"],
    ["#4da6ff", "#096dd9"],
    ["#ff923c", "#d46b08"],
    ["#ff4d4f", "#cf1322"],
  ],

  resolutionColors: ["#ff923c", "#4da6ff", "#52c41a", "#9254de"],

  fontFamily: "Microsoft YaHei, PingFang SC, sans-serif",

  getCommonOption() {
    return {
      backgroundColor: "transparent",
      textStyle: {
        color: this.colors.textSecondary,
        fontFamily: this.fontFamily,
      },
    };
  },

  getTooltip(trigger = "item", formatter = null) {
    const base = {
      trigger: trigger,
      backgroundColor: this.colors.bgTooltip,
      borderColor: this.colors.primary,
      borderWidth: 1,
      textStyle: { color: this.colors.text },
    };
    if (formatter) base.formatter = formatter;
    if (trigger === "axis") {
      base.axisPointer = {
        type: "shadow",
        shadowStyle: { color: "rgba(255, 146, 60, 0.1)" },
      };
    }
    return base;
  },

  getGrid(left = 60, right = 40, top = 25, bottom = 30) {
    return { left, right, top, bottom };
  },

  getAxisLine() {
    return {
      lineStyle: { color: this.colors.axisLine },
    };
  },

  getSplitLine() {
    return {
      lineStyle: {
        color: this.colors.splitLine,
        type: "dashed",
      },
    };
  },

  getXAxisCategory(data, fontSize = 11, rotate = 0) {
    return {
      type: "category",
      data: data,
      axisLine: this.getAxisLine(),
      axisTick: { show: false },
      axisLabel: {
        color: this.colors.textMuted,
        fontSize: fontSize,
        rotate: rotate,
      },
    };
  },

  getYAxisValue(name = "", nameFontSize = 11, labelFontSize = 11) {
    return {
      type: "value",
      name: name,
      nameTextStyle: {
        color: this.colors.textMuted,
        fontSize: nameFontSize,
      },
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: this.colors.textMuted,
        fontSize: labelFontSize,
      },
      splitLine: this.getSplitLine(),
    };
  },

  getYAxisPercent(max = 100, labelColor = null) {
    return {
      type: "value",
      name: "",
      min: 0,
      max: max,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: labelColor || this.colors.textMuted,
        fontSize: 11,
        formatter: "{value}%",
      },
      splitLine: { show: false },
    };
  },

  getLegend(data, top = 5, right = 20, fontSize = 12, orient = "horizontal") {
    return {
      data: data,
      top: top,
      right: right,
      orient: orient,
      textStyle: {
        color: this.colors.textSecondary,
        fontSize: fontSize,
      },
      itemWidth: 16,
      itemHeight: 8,
    };
  },

  linearGradient(x1, y1, x2, y2, colorStart, colorEnd) {
    return {
      type: "linear",
      x: x1,
      y: y1,
      x2: x2,
      y2: y2,
      colorStops: [
        { offset: 0, color: colorStart },
        { offset: 1, color: colorEnd },
      ],
    };
  },

  adjustColor(color, amount) {
    const hex = color.replace("#", "");
    const r = Math.max(0, Math.min(255, parseInt(hex.substr(0, 2), 16) + amount));
    const g = Math.max(0, Math.min(255, parseInt(hex.substr(2, 2), 16) + amount));
    const b = Math.max(0, Math.min(255, parseInt(hex.substr(4, 2), 16) + amount));
    return `rgb(${r}, ${g}, ${b})`;
  },
};

const ChartFactory = {
  charts: {},
  resizeObservers: {},
  pendingResize: null,
  echartsAvailable: false,

  checkECharts() {
    if (typeof echarts !== "undefined") {
      this.echartsAvailable = true;
      return true;
    }
    this.echartsAvailable = false;
    console.warn("ECharts 不可用，图表将无法渲染");
    return false;
  },

  create(id) {
    if (!this.checkECharts()) return null;
    const dom = document.getElementById(id);
    if (!dom) return null;

    this.dispose(id);

    try {
      const chart = echarts.init(dom);
      this.charts[id] = chart;

      const observer = new ResizeObserver(() => {
        this.safeResize(id);
      });
      observer.observe(dom);
      this.resizeObservers[id] = observer;

      return chart;
    } catch (e) {
      console.error(`初始化图表 ${id} 失败:`, e);
      return null;
    }
  },

  get(id) {
    return this.charts[id] || null;
  },

  safeResize(id) {
    const chart = this.charts[id];
    if (!chart || !chart.resize) return;

    try {
      const dom = document.getElementById(id);
      if (dom) {
        const width = dom.clientWidth;
        const height = dom.clientHeight;
        if (width === 0 || height === 0) return;
      }
    } catch (e) {}

    if (this.pendingResize) {
      cancelAnimationFrame(this.pendingResize);
    }
    this.pendingResize = requestAnimationFrame(() => {
      try {
        chart.resize();
      } catch (e) {
        console.warn(`调整图表 ${id} 大小失败:`, e);
      }
      this.pendingResize = null;
    });
  },

  dispose(id) {
    if (this.charts[id]) {
      try {
        this.charts[id].dispose();
      } catch (e) {
        console.warn(`销毁图表 ${id} 失败:`, e);
      }
      delete this.charts[id];
    }
    if (this.resizeObservers[id]) {
      try {
        this.resizeObservers[id].disconnect();
      } catch (e) {
        console.warn(`移除 ResizeObserver ${id} 失败:`, e);
      }
      delete this.resizeObservers[id];
    }
  },

  resizeAll() {
    if (!this.checkECharts()) return;
    Object.keys(this.charts).forEach((id) => {
      this.safeResize(id);
    });
  },

  setOption(chart, option, notMerge = true) {
    if (!chart || !this.checkECharts()) return false;
    try {
      chart.setOption(option, notMerge);
      return true;
    } catch (e) {
      console.error("设置图表选项失败:", e);
      return false;
    }
  },
};

const ChartRegistry = {
  definitions: {},

  register(key, definition) {
    this.definitions[key] = {
      ...definition,
      key,
    };
  },

  get(key) {
    return this.definitions[key] || null;
  },

  buildOption(key, data) {
    const def = this.get(key);
    if (!def) {
      console.error(`未找到图表定义: ${key}`);
      return null;
    }
    const baseOption = Theme.getCommonOption();
    const customOption = def.buildOption(data);
    return { ...baseOption, ...customOption };
  },

  render(key, data, chartId = null) {
    const def = this.get(key);
    if (!def) {
      console.error(`未找到图表定义: ${key}`);
      return null;
    }
    const id = chartId || `${key}Chart`;
    let chart = ChartFactory.get(id);
    if (!chart) {
      chart = ChartFactory.create(id);
    }
    const option = this.buildOption(key, data);
    if (option) {
      ChartFactory.setOption(chart, option, true);
    }
    return chart;
  },
};

ChartRegistry.register("rose", {
  dataKey: "typeTotal",
  buildOption(typeData) {
    const safeData = typeData || {};
    const data = DataGenerator.caseTypes.map((type, index) => ({
      name: type,
      value: safeData[type] || 0,
      itemStyle: {
        color: Theme.linearGradient(
          0,
          0,
          1,
          1,
          Theme.typeColors[index],
          Theme.adjustColor(Theme.typeColors[index], -30),
        ),
      },
    }));

    return {
      tooltip: Theme.getTooltip("item", "{b}: {c}件 ({d}%)"),
      legend: {
        orient: "vertical",
        right: 20,
        top: "center",
        textStyle: {
          color: Theme.colors.textSecondary,
          fontSize: 14,
        },
        itemWidth: 14,
        itemHeight: 14,
        itemGap: 16,
      },
      series: [
        {
          name: "诉求类型",
          type: "pie",
          radius: ["15%", "70%"],
          center: ["38%", "50%"],
          roseType: "radius",
          data: data,
          label: {
            show: true,
            color: Theme.colors.text,
            fontSize: 13,
            formatter: "{b}\n{c}件",
          },
          labelLine: {
            lineStyle: {
              color: Theme.colors.primary,
              opacity: 0.6,
            },
          },
          itemStyle: {
            borderRadius: 6,
            borderColor: Theme.colors.bgPanel,
            borderWidth: 2,
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 20,
              shadowColor: Theme.colors.shadowPrimary,
            },
            scale: true,
            scaleSize: 10,
          },
        },
      ],
    };
  },
});

ChartRegistry.register("ranking", {
  dataKey: "districtRanking",
  buildOption(rankingData) {
    const safeData = Array.isArray(rankingData) ? rankingData : [];
    const names = safeData.map((d) => d.name);
    const values = safeData.map((d) => d.resolved);
    const rates = safeData.map((d) => d.resolveRate);

    return {
      tooltip: Theme.getTooltip("axis", (params) => {
        const idx = params[0].dataIndex;
        const d = safeData[idx];
        if (!d) return "";
        return `${d.name}<br/>已化解: ${d.resolved}件<br/>化解率: ${d.resolveRate}%<br/>受理总数: ${d.total}件`;
      }),
      grid: Theme.getGrid(100, 80, 20, 20),
      xAxis: [
        {
          ...Theme.getYAxisValue(),
          axisLabel: {
            color: Theme.colors.textMuted,
            fontSize: 11,
          },
        },
        {
          ...Theme.getYAxisPercent(100, Theme.colors.green),
        },
      ],
      yAxis: {
        type: "category",
        data: names,
        inverse: true,
        axisLine: Theme.getAxisLine(),
        axisTick: { show: false },
        axisLabel: {
          color: Theme.colors.text,
          fontSize: 13,
          interval: 0,
        },
      },
      series: [
        {
          type: "bar",
          data: values,
          barWidth: 14,
          xAxisIndex: 0,
          itemStyle: {
            borderRadius: [0, 7, 7, 0],
            color: Theme.linearGradient(
              0,
              0,
              1,
              0,
              "rgba(255, 146, 60, 0.3)",
              Theme.colors.primary,
            ),
          },
          label: {
            show: true,
            position: "right",
            color: Theme.colors.primaryLight,
            fontSize: 12,
            formatter: "{c}",
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 15,
              shadowColor: Theme.colors.shadowPrimaryLight,
            },
          },
        },
        {
          type: "line",
          data: rates,
          xAxisIndex: 1,
          showSymbol: false,
          lineStyle: {
            color: Theme.colors.green,
            width: 2,
            type: "dashed",
          },
          label: {
            show: true,
            position: "right",
            color: Theme.colors.green,
            fontSize: 11,
            formatter: "{c}%",
          },
        },
      ],
    };
  },
});

ChartRegistry.register("trend", {
  dataKey: "monthTotal",
  buildOption(monthData) {
    const safeData = monthData || {};
    const months = Object.keys(safeData);
    const acceptData = months.map((m) => safeData[m]?.accept || 0);
    const resolveData = months.map((m) => safeData[m]?.resolve || 0);
    const rateData = months.map((m) =>
      (safeData[m]?.accept || 0) > 0
        ? parseFloat(
            (((safeData[m]?.resolve || 0) / (safeData[m]?.accept || 1)) * 100).toFixed(1),
          )
        : 0,
    );

    return {
      tooltip: Theme.getTooltip("axis"),
      legend: Theme.getLegend(["受理件数", "化解件数", "化解率"], 5, 20, 12),
      grid: Theme.getGrid(60, 60, 50, 30),
      xAxis: Theme.getXAxisCategory(months, 11),
      yAxis: [
        {
          ...Theme.getYAxisValue("件数", 11, 11),
        },
        {
          ...Theme.getYAxisPercent(100),
          name: "化解率(%)",
          nameTextStyle: {
            color: Theme.colors.textMuted,
            fontSize: 11,
          },
        },
      ],
      series: [
        {
          name: "受理件数",
          type: "bar",
          data: acceptData,
          barWidth: 10,
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: Theme.linearGradient(
              0,
              0,
              0,
              1,
              "rgba(77, 166, 255, 0.8)",
              "rgba(77, 166, 255, 0.2)",
            ),
          },
        },
        {
          name: "化解件数",
          type: "bar",
          data: resolveData,
          barWidth: 10,
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: Theme.linearGradient(
              0,
              0,
              0,
              1,
              Theme.colors.primary,
              "rgba(255, 146, 60, 0.3)",
            ),
          },
        },
        {
          name: "化解率",
          type: "line",
          yAxisIndex: 1,
          data: rateData,
          smooth: true,
          symbol: "circle",
          symbolSize: 8,
          lineStyle: {
            color: Theme.colors.green,
            width: 2,
          },
          itemStyle: {
            color: Theme.colors.green,
            borderColor: Theme.colors.green,
            borderWidth: 2,
          },
          areaStyle: {
            color: Theme.linearGradient(
              0,
              0,
              0,
              1,
              "rgba(82, 196, 26, 0.2)",
              "rgba(82, 196, 26, 0)",
            ),
          },
        },
      ],
    };
  },
});

ChartRegistry.register("duration", {
  dataKey: "durationTotal",
  buildOption(durationData) {
    const safeData = durationData || {};
    const categories = Object.keys(safeData);
    const values = categories.map((c) => safeData[c] || 0);

    const total = values.reduce((a, b) => a + b, 0);
    const percentages = values.map((v) =>
      total > 0 ? parseFloat(((v / total) * 100).toFixed(1)) : 0,
    );

    return {
      tooltip: Theme.getTooltip("axis", (params) => {
        if (!params || !params[0]) return "";
        const idx = params[0].dataIndex;
        return `${categories[idx] || ""}<br/>件数: ${values[idx] || 0}件<br/>占比: ${
          percentages[idx] || 0
        }%`;
      }),
      grid: Theme.getGrid(60, 40, 25, 30),
      xAxis: Theme.getXAxisCategory(categories, 11, 0),
      yAxis: Theme.getYAxisValue("", 11, 11),
      series: [
        {
          type: "bar",
          data: values,
          barWidth: 28,
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: (params) => {
              const pair = Theme.durationColors[params.dataIndex];
              return Theme.linearGradient(0, 0, 0, 1, pair[0], pair[1]);
            },
          },
          label: {
            show: true,
            position: "top",
            color: Theme.colors.primaryLight,
            fontSize: 12,
            formatter: (params) => `${values[params.dataIndex] || 0}件`,
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 15,
              shadowColor: Theme.colors.shadowPrimary,
            },
          },
        },
      ],
    };
  },
});

ChartRegistry.register("resolution", {
  dataKey: "resolutionTotal",
  buildOption(resolutionData) {
    const safeData = resolutionData || {};
    const methods = DataGenerator.resolutionMethods;
    const colors = Theme.resolutionColors;

    const totalData = methods.map((m) => safeData[m]?.total || 0);
    const resolvedData = methods.map((m) => safeData[m]?.resolved || 0);
    const rateData = methods.map((m) => {
      const total = safeData[m]?.total || 0;
      const resolved = safeData[m]?.resolved || 0;
      return total > 0 ? parseFloat(((resolved / total) * 100).toFixed(1)) : 0;
    });

    return {
      tooltip: Theme.getTooltip("axis"),
      legend: Theme.getLegend(["承办量", "化解量", "化解成功率"], 5, 20, 12),
      grid: Theme.getGrid(60, 60, 50, 30),
      xAxis: Theme.getXAxisCategory(methods, 11),
      yAxis: [
        {
          ...Theme.getYAxisValue("件数", 11, 11),
        },
        {
          ...Theme.getYAxisPercent(100),
          name: "成功率(%)",
          nameTextStyle: {
            color: Theme.colors.textMuted,
            fontSize: 11,
          },
        },
      ],
      series: [
        {
          name: "承办量",
          type: "bar",
          data: totalData,
          barWidth: 16,
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: (params) =>
              Theme.linearGradient(
                0,
                0,
                0,
                1,
                colors[params.dataIndex],
                Theme.adjustColor(colors[params.dataIndex], -50),
              ),
          },
          label: {
            show: true,
            position: "top",
            color: Theme.colors.primaryLight,
            fontSize: 11,
            formatter: "{c}",
          },
        },
        {
          name: "化解量",
          type: "bar",
          data: resolvedData,
          barWidth: 16,
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: (params) =>
              Theme.linearGradient(
                0,
                0,
                0,
                1,
                Theme.adjustColor(colors[params.dataIndex], 30),
                colors[params.dataIndex],
              ),
          },
          label: {
            show: true,
            position: "top",
            color: Theme.colors.green,
            fontSize: 11,
            formatter: "{c}",
          },
        },
        {
          name: "化解成功率",
          type: "line",
          yAxisIndex: 1,
          data: rateData,
          smooth: true,
          symbol: "circle",
          symbolSize: 8,
          lineStyle: {
            color: Theme.colors.primary,
            width: 2,
          },
          itemStyle: {
            color: Theme.colors.primary,
            borderColor: Theme.colors.primary,
            borderWidth: 2,
          },
          areaStyle: {
            color: Theme.linearGradient(
              0,
              0,
              0,
              1,
              "rgba(255, 146, 60, 0.2)",
              "rgba(255, 146, 60, 0)",
            ),
          },
          label: {
            show: true,
            position: "top",
            color: Theme.colors.primary,
            fontSize: 11,
            formatter: "{c}%",
          },
        },
      ],
    };
  },
});

ChartRegistry.register("drillType", {
  buildOption(typeData) {
    const safeData = typeData || {};
    const data = DataGenerator.caseTypes.map((type, index) => ({
      name: type,
      value: safeData[type] || 0,
      itemStyle: { color: Theme.typeColors[index] },
    }));

    return {
      tooltip: Theme.getTooltip("item", "{b}: {c}件 ({d}%)"),
      legend: {
        orient: "horizontal",
        bottom: 0,
        textStyle: {
          color: Theme.colors.textSecondary,
          fontSize: 11,
        },
        itemWidth: 10,
        itemHeight: 10,
      },
      series: [
        {
          type: "pie",
          radius: ["35%", "65%"],
          center: ["50%", "45%"],
          data: data,
          label: {
            show: true,
            color: Theme.colors.text,
            fontSize: 11,
            formatter: "{b}:{c}",
          },
          itemStyle: {
            borderColor: Theme.colors.bgPanel,
            borderWidth: 2,
          },
        },
      ],
    };
  },
});

ChartRegistry.register("drillTrend", {
  buildOption(monthData) {
    const safeData = monthData || {};
    const months = Object.keys(safeData);
    const acceptData = months.map((m) => safeData[m]?.accept || 0);
    const resolveData = months.map((m) => safeData[m]?.resolve || 0);

    return {
      tooltip: Theme.getTooltip("axis"),
      legend: Theme.getLegend(["受理", "化解"], 0, 10, 11),
      grid: Theme.getGrid(40, 20, 35, 25),
      xAxis: Theme.getXAxisCategory(months, 10),
      yAxis: Theme.getYAxisValue("", 11, 10),
      series: [
        {
          name: "受理",
          type: "line",
          data: acceptData,
          smooth: true,
          symbol: "circle",
          symbolSize: 6,
          lineStyle: { color: Theme.colors.blue, width: 2 },
          itemStyle: { color: Theme.colors.blue },
          areaStyle: {
            color: Theme.linearGradient(
              0,
              0,
              0,
              1,
              "rgba(77, 166, 255, 0.3)",
              "rgba(77, 166, 255, 0)",
            ),
          },
        },
        {
          name: "化解",
          type: "line",
          data: resolveData,
          smooth: true,
          symbol: "circle",
          symbolSize: 6,
          lineStyle: { color: Theme.colors.primary, width: 2 },
          itemStyle: { color: Theme.colors.primary },
          areaStyle: {
            color: Theme.linearGradient(
              0,
              0,
              0,
              1,
              "rgba(255, 146, 60, 0.3)",
              "rgba(255, 146, 60, 0)",
            ),
          },
        },
      ],
    };
  },
});

const ChartManager = {
  init(id) {
    return ChartFactory.create(id);
  },
  get(id) {
    return ChartFactory.get(id);
  },
  dispose(id) {
    ChartFactory.dispose(id);
  },
  resizeAll() {
    ChartFactory.resizeAll();
  },
  safeResize(id) {
    ChartFactory.safeResize(id);
  },
  setOption(chart, option, notMerge = true) {
    return ChartFactory.setOption(chart, option, notMerge);
  },
  checkECharts() {
    return ChartFactory.checkECharts();
  },

  get colors() {
    return Theme.colors;
  },
  get typeColors() {
    return Theme.typeColors;
  },

  adjustColor(color, amount) {
    return Theme.adjustColor(color, amount);
  },
  getCommonOption() {
    return Theme.getCommonOption();
  },

  getRoseOption(typeData) {
    return ChartRegistry.buildOption("rose", typeData);
  },
  getRankingOption(rankingData) {
    return ChartRegistry.buildOption("ranking", rankingData);
  },
  getTrendOption(monthData) {
    return ChartRegistry.buildOption("trend", monthData);
  },
  getDurationOption(durationData) {
    return ChartRegistry.buildOption("duration", durationData);
  },
  getResolutionOption(resolutionData) {
    return ChartRegistry.buildOption("resolution", resolutionData);
  },
  getDrillTypeOption(typeData) {
    return ChartRegistry.buildOption("drillType", typeData);
  },
  getDrillTrendOption(monthData) {
    return ChartRegistry.buildOption("drillTrend", monthData);
  },
};
