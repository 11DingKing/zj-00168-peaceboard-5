const ChartManager = {
  charts: {},
  resizeObservers: {},
  pendingResize: null,
  echartsAvailable: false,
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
  },

  typeColors: ["#ff923c", "#4da6ff", "#52c41a", "#13c2c2", "#9254de"],

  checkECharts() {
    if (typeof echarts !== "undefined") {
      this.echartsAvailable = true;
      return true;
    }
    this.echartsAvailable = false;
    console.warn("ECharts 不可用，图表将无法渲染");
    return false;
  },

  init(id) {
    if (!this.checkECharts()) return null;
    const dom = document.getElementById(id);
    if (!dom) return null;

    if (this.charts[id]) {
      try {
        this.charts[id].dispose();
      } catch (e) {
        console.warn(`销毁旧图表 ${id} 失败:`, e);
      }
      this.charts[id] = null;
    }

    if (this.resizeObservers[id]) {
      try {
        this.resizeObservers[id].disconnect();
      } catch (e) {
        console.warn(`移除旧 ResizeObserver ${id} 失败:`, e);
      }
      this.resizeObservers[id] = null;
    }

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
        if (width === 0 || height === 0) {
          return;
        }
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

  getCommonOption() {
    return {
      backgroundColor: "transparent",
      textStyle: {
        color: this.colors.textSecondary,
        fontFamily: "Microsoft YaHei, PingFang SC, sans-serif",
      },
    };
  },

  getRoseOption(typeData) {
    const safeTypeData = typeData || {};
    const data = DataGenerator.caseTypes.map((type, index) => ({
      name: type,
      value: safeTypeData[type] || 0,
      itemStyle: {
        color: {
          type: "linear",
          x: 0,
          y: 0,
          x2: 1,
          y2: 1,
          colorStops: [
            { offset: 0, color: this.typeColors[index] },
            { offset: 1, color: this.adjustColor(this.typeColors[index], -30) },
          ],
        },
      },
    }));

    return {
      ...this.getCommonOption(),
      tooltip: {
        trigger: "item",
        backgroundColor: "rgba(13, 32, 61, 0.95)",
        borderColor: this.colors.primary,
        borderWidth: 1,
        textStyle: { color: this.colors.text },
        formatter: "{b}: {c}件 ({d}%)",
      },
      legend: {
        orient: "vertical",
        right: 20,
        top: "center",
        textStyle: {
          color: this.colors.textSecondary,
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
            color: this.colors.text,
            fontSize: 13,
            formatter: "{b}\n{c}件",
          },
          labelLine: {
            lineStyle: {
              color: this.colors.primary,
              opacity: 0.6,
            },
          },
          itemStyle: {
            borderRadius: 6,
            borderColor: "rgba(10, 22, 40, 0.8)",
            borderWidth: 2,
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 20,
              shadowColor: "rgba(255, 146, 60, 0.5)",
            },
            scale: true,
            scaleSize: 10,
          },
        },
      ],
    };
  },

  getRankingOption(rankingData) {
    const safeRankingData = Array.isArray(rankingData) ? rankingData : [];
    const names = safeRankingData.map((d) => d.name);
    const values = safeRankingData.map((d) => d.resolved);
    const rates = safeRankingData.map((d) => d.resolveRate);

    return {
      ...this.getCommonOption(),
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(13, 32, 61, 0.95)",
        borderColor: this.colors.primary,
        borderWidth: 1,
        textStyle: { color: this.colors.text },
        formatter: (params) => {
          const idx = params[0].dataIndex;
          const d = safeRankingData[idx];
          if (!d) return "";
          return `${d.name}<br/>已化解: ${d.resolved}件<br/>化解率: ${d.resolveRate}%<br/>受理总数: ${d.total}件`;
        },
        axisPointer: {
          type: "shadow",
          shadowStyle: {
            color: "rgba(255, 146, 60, 0.1)",
          },
        },
      },
      grid: {
        left: 100,
        right: 80,
        top: 20,
        bottom: 20,
      },
      xAxis: [
        {
          type: "value",
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: this.colors.textMuted,
            fontSize: 11,
          },
          splitLine: {
            lineStyle: {
              color: "rgba(255, 255, 255, 0.05)",
              type: "dashed",
            },
          },
        },
        {
          type: "value",
          min: 0,
          max: 100,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: this.colors.green,
            fontSize: 11,
            formatter: "{value}%",
          },
          splitLine: { show: false },
        },
      ],
      yAxis: {
        type: "category",
        data: names,
        inverse: true,
        axisLine: {
          lineStyle: {
            color: "rgba(255, 146, 60, 0.3)",
          },
        },
        axisTick: { show: false },
        axisLabel: {
          color: this.colors.text,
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
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 1,
              y2: 0,
              colorStops: [
                { offset: 0, color: "rgba(255, 146, 60, 0.3)" },
                { offset: 1, color: this.colors.primary },
              ],
            },
          },
          label: {
            show: true,
            position: "right",
            color: this.colors.primaryLight,
            fontSize: 12,
            formatter: "{c}",
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 15,
              shadowColor: "rgba(255, 146, 60, 0.6)",
            },
          },
        },
        {
          type: "line",
          data: rates,
          xAxisIndex: 1,
          showSymbol: false,
          lineStyle: {
            color: this.colors.green,
            width: 2,
            type: "dashed",
          },
          label: {
            show: true,
            position: "right",
            color: this.colors.green,
            fontSize: 11,
            formatter: "{c}%",
          },
        },
      ],
    };
  },

  getTrendOption(monthData) {
    const safeMonthData = monthData || {};
    const months = Object.keys(safeMonthData);
    const acceptData = months.map((m) => safeMonthData[m]?.accept || 0);
    const resolveData = months.map((m) => safeMonthData[m]?.resolve || 0);
    const rateData = months.map((m) =>
      (safeMonthData[m]?.accept || 0) > 0
        ? parseFloat(
            (
              ((safeMonthData[m]?.resolve || 0) /
                (safeMonthData[m]?.accept || 1)) *
              100
            ).toFixed(1),
          )
        : 0,
    );

    return {
      ...this.getCommonOption(),
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(13, 32, 61, 0.95)",
        borderColor: this.colors.primary,
        borderWidth: 1,
        textStyle: { color: this.colors.text },
      },
      legend: {
        data: ["受理件数", "化解件数", "化解率"],
        top: 5,
        right: 20,
        textStyle: {
          color: this.colors.textSecondary,
          fontSize: 12,
        },
        itemWidth: 16,
        itemHeight: 8,
      },
      grid: {
        left: 60,
        right: 60,
        top: 50,
        bottom: 30,
      },
      xAxis: {
        type: "category",
        data: months,
        axisLine: {
          lineStyle: {
            color: "rgba(255, 146, 60, 0.3)",
          },
        },
        axisTick: { show: false },
        axisLabel: {
          color: this.colors.textMuted,
          fontSize: 11,
        },
      },
      yAxis: [
        {
          type: "value",
          name: "件数",
          nameTextStyle: {
            color: this.colors.textMuted,
            fontSize: 11,
          },
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: this.colors.textMuted,
            fontSize: 11,
          },
          splitLine: {
            lineStyle: {
              color: "rgba(255, 255, 255, 0.05)",
              type: "dashed",
            },
          },
        },
        {
          type: "value",
          name: "化解率(%)",
          nameTextStyle: {
            color: this.colors.textMuted,
            fontSize: 11,
          },
          min: 0,
          max: 100,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: this.colors.textMuted,
            fontSize: 11,
            formatter: "{value}%",
          },
          splitLine: { show: false },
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
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: "rgba(77, 166, 255, 0.8)" },
                { offset: 1, color: "rgba(77, 166, 255, 0.2)" },
              ],
            },
          },
        },
        {
          name: "化解件数",
          type: "bar",
          data: resolveData,
          barWidth: 10,
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: this.colors.primary },
                { offset: 1, color: "rgba(255, 146, 60, 0.3)" },
              ],
            },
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
            color: this.colors.green,
            width: 2,
          },
          itemStyle: {
            color: this.colors.green,
            borderColor: this.colors.green,
            borderWidth: 2,
          },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: "rgba(82, 196, 26, 0.2)" },
                { offset: 1, color: "rgba(82, 196, 26, 0)" },
              ],
            },
          },
        },
      ],
    };
  },

  getDurationOption(durationData) {
    const safeDurationData = durationData || {};
    const categories = Object.keys(safeDurationData);
    const values = categories.map((c) => safeDurationData[c] || 0);

    const total = values.reduce((a, b) => a + b, 0);
    const percentages = values.map((v) =>
      total > 0 ? parseFloat(((v / total) * 100).toFixed(1)) : 0,
    );

    return {
      ...this.getCommonOption(),
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(13, 32, 61, 0.95)",
        borderColor: this.colors.primary,
        borderWidth: 1,
        textStyle: { color: this.colors.text },
        formatter: (params) => {
          if (!params || !params[0]) return "";
          const idx = params[0].dataIndex;
          return `${categories[idx] || ""}<br/>件数: ${values[idx] || 0}件<br/>占比: ${percentages[idx] || 0}%`;
        },
        axisPointer: {
          type: "shadow",
          shadowStyle: {
            color: "rgba(255, 146, 60, 0.1)",
          },
        },
      },
      grid: {
        left: 60,
        right: 40,
        top: 25,
        bottom: 30,
      },
      xAxis: {
        type: "category",
        data: categories,
        axisLine: {
          lineStyle: {
            color: "rgba(255, 146, 60, 0.3)",
          },
        },
        axisTick: { show: false },
        axisLabel: {
          color: this.colors.textMuted,
          fontSize: 11,
          rotate: 0,
        },
      },
      yAxis: {
        type: "value",
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: this.colors.textMuted,
          fontSize: 11,
        },
        splitLine: {
          lineStyle: {
            color: "rgba(255, 255, 255, 0.05)",
            type: "dashed",
          },
        },
      },
      series: [
        {
          type: "bar",
          data: values,
          barWidth: 28,
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
            color: (params) => {
              const colors = [
                ["#52c41a", "#237804"],
                ["#13c2c2", "#08979c"],
                ["#4da6ff", "#096dd9"],
                ["#ff923c", "#d46b08"],
                ["#ff4d4f", "#cf1322"],
              ];
              return {
                type: "linear",
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: colors[params.dataIndex][0] },
                  { offset: 1, color: colors[params.dataIndex][1] },
                ],
              };
            },
          },
          label: {
            show: true,
            position: "top",
            color: this.colors.primaryLight,
            fontSize: 12,
            formatter: (params) => `${values[params.dataIndex] || 0}件`,
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 15,
              shadowColor: "rgba(255, 146, 60, 0.5)",
            },
          },
        },
      ],
    };
  },

  getDrillTypeOption(typeData) {
    const safeTypeData = typeData || {};
    const data = DataGenerator.caseTypes.map((type, index) => ({
      name: type,
      value: safeTypeData[type] || 0,
      itemStyle: { color: this.typeColors[index] },
    }));

    return {
      ...this.getCommonOption(),
      tooltip: {
        trigger: "item",
        backgroundColor: "rgba(13, 32, 61, 0.95)",
        borderColor: this.colors.primary,
        borderWidth: 1,
        textStyle: { color: this.colors.text },
        formatter: "{b}: {c}件 ({d}%)",
      },
      legend: {
        orient: "horizontal",
        bottom: 0,
        textStyle: {
          color: this.colors.textSecondary,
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
            color: this.colors.text,
            fontSize: 11,
            formatter: "{b}:{c}",
          },
          itemStyle: {
            borderColor: "rgba(10, 22, 40, 0.8)",
            borderWidth: 2,
          },
        },
      ],
    };
  },

  getDrillTrendOption(monthData) {
    const safeMonthData = monthData || {};
    const months = Object.keys(safeMonthData);
    const acceptData = months.map((m) => safeMonthData[m]?.accept || 0);
    const resolveData = months.map((m) => safeMonthData[m]?.resolve || 0);

    return {
      ...this.getCommonOption(),
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(13, 32, 61, 0.95)",
        borderColor: this.colors.primary,
        borderWidth: 1,
        textStyle: { color: this.colors.text },
      },
      legend: {
        data: ["受理", "化解"],
        top: 0,
        right: 10,
        textStyle: {
          color: this.colors.textSecondary,
          fontSize: 11,
        },
        itemWidth: 12,
        itemHeight: 6,
      },
      grid: {
        left: 40,
        right: 20,
        top: 35,
        bottom: 25,
      },
      xAxis: {
        type: "category",
        data: months,
        axisLine: {
          lineStyle: { color: "rgba(255, 146, 60, 0.3)" },
        },
        axisTick: { show: false },
        axisLabel: {
          color: this.colors.textMuted,
          fontSize: 10,
        },
      },
      yAxis: {
        type: "value",
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: this.colors.textMuted,
          fontSize: 10,
        },
        splitLine: {
          lineStyle: {
            color: "rgba(255, 255, 255, 0.05)",
            type: "dashed",
          },
        },
      },
      series: [
        {
          name: "受理",
          type: "line",
          data: acceptData,
          smooth: true,
          symbol: "circle",
          symbolSize: 6,
          lineStyle: { color: this.colors.blue, width: 2 },
          itemStyle: { color: this.colors.blue },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: "rgba(77, 166, 255, 0.3)" },
                { offset: 1, color: "rgba(77, 166, 255, 0)" },
              ],
            },
          },
        },
        {
          name: "化解",
          type: "line",
          data: resolveData,
          smooth: true,
          symbol: "circle",
          symbolSize: 6,
          lineStyle: { color: this.colors.primary, width: 2 },
          itemStyle: { color: this.colors.primary },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: "rgba(255, 146, 60, 0.3)" },
                { offset: 1, color: "rgba(255, 146, 60, 0)" },
              ],
            },
          },
        },
      ],
    };
  },

  getResolutionOption(resolutionData) {
    const safeResolutionData = resolutionData || {};
    const methods = DataGenerator.resolutionMethods;
    const colors = DataGenerator.resolutionMethodColors;

    const totalData = methods.map((m) => safeResolutionData[m]?.total || 0);
    const resolvedData = methods.map(
      (m) => safeResolutionData[m]?.resolved || 0,
    );
    const rateData = methods.map((m) => {
      const total = safeResolutionData[m]?.total || 0;
      const resolved = safeResolutionData[m]?.resolved || 0;
      return total > 0 ? parseFloat(((resolved / total) * 100).toFixed(1)) : 0;
    });

    return {
      ...this.getCommonOption(),
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(13, 32, 61, 0.95)",
        borderColor: this.colors.primary,
        borderWidth: 1,
        textStyle: { color: this.colors.text },
        axisPointer: {
          type: "shadow",
          shadowStyle: {
            color: "rgba(255, 146, 60, 0.1)",
          },
        },
      },
      legend: {
        data: ["承办量", "化解量", "化解成功率"],
        top: 5,
        right: 20,
        textStyle: {
          color: this.colors.textSecondary,
          fontSize: 12,
        },
        itemWidth: 16,
        itemHeight: 8,
      },
      grid: {
        left: 60,
        right: 60,
        top: 50,
        bottom: 30,
      },
      xAxis: {
        type: "category",
        data: methods,
        axisLine: {
          lineStyle: {
            color: "rgba(255, 146, 60, 0.3)",
          },
        },
        axisTick: { show: false },
        axisLabel: {
          color: this.colors.textMuted,
          fontSize: 11,
        },
      },
      yAxis: [
        {
          type: "value",
          name: "件数",
          nameTextStyle: {
            color: this.colors.textMuted,
            fontSize: 11,
          },
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: this.colors.textMuted,
            fontSize: 11,
          },
          splitLine: {
            lineStyle: {
              color: "rgba(255, 255, 255, 0.05)",
              type: "dashed",
            },
          },
        },
        {
          type: "value",
          name: "成功率(%)",
          nameTextStyle: {
            color: this.colors.textMuted,
            fontSize: 11,
          },
          min: 0,
          max: 100,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: this.colors.textMuted,
            fontSize: 11,
            formatter: "{value}%",
          },
          splitLine: { show: false },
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
            color: (params) => ({
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: colors[params.dataIndex] },
                {
                  offset: 1,
                  color: this.adjustColor(colors[params.dataIndex], -50),
                },
              ],
            }),
          },
          label: {
            show: true,
            position: "top",
            color: this.colors.primaryLight,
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
            color: (params) => ({
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                {
                  offset: 0,
                  color: this.adjustColor(colors[params.dataIndex], 30),
                },
                { offset: 1, color: colors[params.dataIndex] },
              ],
            }),
          },
          label: {
            show: true,
            position: "top",
            color: this.colors.accentGreen,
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
            color: this.colors.primary,
            width: 2,
          },
          itemStyle: {
            color: this.colors.primary,
            borderColor: this.colors.primary,
            borderWidth: 2,
          },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: "rgba(255, 146, 60, 0.2)" },
                { offset: 1, color: "rgba(255, 146, 60, 0)" },
              ],
            },
          },
          label: {
            show: true,
            position: "top",
            color: this.colors.primary,
            fontSize: 11,
            formatter: "{c}%",
          },
        },
      ],
    };
  },

  adjustColor(color, amount) {
    const hex = color.replace("#", "");
    const r = Math.max(
      0,
      Math.min(255, parseInt(hex.substr(0, 2), 16) + amount),
    );
    const g = Math.max(
      0,
      Math.min(255, parseInt(hex.substr(2, 2), 16) + amount),
    );
    const b = Math.max(
      0,
      Math.min(255, parseInt(hex.substr(4, 2), 16) + amount),
    );
    return `rgb(${r}, ${g}, ${b})`;
  },
};
