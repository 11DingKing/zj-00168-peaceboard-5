const ChartManager = {
    charts: {},
    colors: {
        primary: '#ff923c',
        primaryLight: '#ffb37a',
        primaryDark: '#e67e22',
        blue: '#4da6ff',
        green: '#52c41a',
        cyan: '#13c2c2',
        purple: '#9254de',
        red: '#ff4d4f',
        text: '#ffffff',
        textSecondary: '#a8c5e8',
        textMuted: '#6b8db3'
    },

    typeColors: ['#ff923c', '#4da6ff', '#52c41a', '#13c2c2', '#9254de'],

    init(id) {
        const dom = document.getElementById(id);
        if (!dom) return null;
        const chart = echarts.init(dom);
        this.charts[id] = chart;
        
        window.addEventListener('resize', () => {
            chart.resize();
        });
        
        return chart;
    },

    get(id) {
        return this.charts[id];
    },

    resizeAll() {
        Object.values(this.charts).forEach(chart => {
            if (chart && chart.resize) chart.resize();
        });
    },

    getCommonOption() {
        return {
            backgroundColor: 'transparent',
            textStyle: {
                color: this.colors.textSecondary,
                fontFamily: 'Microsoft YaHei, PingFang SC, sans-serif'
            }
        };
    },

    getRoseOption(typeData) {
        const data = DataGenerator.caseTypes.map((type, index) => ({
            name: type,
            value: typeData[type] || 0,
            itemStyle: {
                color: {
                    type: 'linear',
                    x: 0, y: 0, x2: 1, y2: 1,
                    colorStops: [
                        { offset: 0, color: this.typeColors[index] },
                        { offset: 1, color: this.adjustColor(this.typeColors[index], -30) }
                    ]
                }
            }
        }));

        return {
            ...this.getCommonOption(),
            tooltip: {
                trigger: 'item',
                backgroundColor: 'rgba(13, 32, 61, 0.95)',
                borderColor: this.colors.primary,
                borderWidth: 1,
                textStyle: { color: this.colors.text },
                formatter: '{b}: {c}件 ({d}%)'
            },
            legend: {
                orient: 'vertical',
                right: 20,
                top: 'center',
                textStyle: {
                    color: this.colors.textSecondary,
                    fontSize: 14
                },
                itemWidth: 14,
                itemHeight: 14,
                itemGap: 16
            },
            series: [{
                name: '诉求类型',
                type: 'pie',
                radius: ['15%', '70%'],
                center: ['38%', '50%'],
                roseType: 'radius',
                data: data,
                label: {
                    show: true,
                    color: this.colors.text,
                    fontSize: 13,
                    formatter: '{b}\n{c}件'
                },
                labelLine: {
                    lineStyle: {
                        color: this.colors.primary,
                        opacity: 0.6
                    }
                },
                itemStyle: {
                    borderRadius: 6,
                    borderColor: 'rgba(10, 22, 40, 0.8)',
                    borderWidth: 2
                },
                emphasis: {
                    itemStyle: {
                        shadowBlur: 20,
                        shadowColor: 'rgba(255, 146, 60, 0.5)'
                    },
                    scale: true,
                    scaleSize: 10
                }
            }]
        };
    },

    getRankingOption(rankingData) {
        const names = rankingData.map(d => d.name);
        const values = rankingData.map(d => d.resolved);
        const rates = rankingData.map(d => d.resolveRate);

        return {
            ...this.getCommonOption(),
            tooltip: {
                trigger: 'axis',
                backgroundColor: 'rgba(13, 32, 61, 0.95)',
                borderColor: this.colors.primary,
                borderWidth: 1,
                textStyle: { color: this.colors.text },
                formatter: (params) => {
                    const idx = params[0].dataIndex;
                    const d = rankingData[idx];
                    return `${d.name}<br/>已化解: ${d.resolved}件<br/>化解率: ${d.resolveRate}%<br/>受理总数: ${d.total}件`;
                },
                axisPointer: {
                    type: 'shadow',
                    shadowStyle: {
                        color: 'rgba(255, 146, 60, 0.1)'
                    }
                }
            },
            grid: {
                left: 100,
                right: 60,
                top: 20,
                bottom: 20
            },
            xAxis: {
                type: 'value',
                axisLine: { show: false },
                axisTick: { show: false },
                axisLabel: {
                    color: this.colors.textMuted,
                    fontSize: 11
                },
                splitLine: {
                    lineStyle: {
                        color: 'rgba(255, 255, 255, 0.05)',
                        type: 'dashed'
                    }
                }
            },
            yAxis: {
                type: 'category',
                data: names,
                inverse: true,
                axisLine: {
                    lineStyle: {
                        color: 'rgba(255, 146, 60, 0.3)'
                    }
                },
                axisTick: { show: false },
                axisLabel: {
                    color: this.colors.text,
                    fontSize: 13,
                    interval: 0
                }
            },
            series: [
                {
                    type: 'bar',
                    data: values,
                    barWidth: 14,
                    itemStyle: {
                        borderRadius: [0, 7, 7, 0],
                        color: {
                            type: 'linear',
                            x: 0, y: 0, x2: 1, y2: 0,
                            colorStops: [
                                { offset: 0, color: 'rgba(255, 146, 60, 0.3)' },
                                { offset: 1, color: this.colors.primary }
                            ]
                        }
                    },
                    label: {
                        show: true,
                        position: 'right',
                        color: this.colors.primaryLight,
                        fontSize: 12,
                        formatter: '{c}'
                    },
                    emphasis: {
                        itemStyle: {
                            shadowBlur: 15,
                            shadowColor: 'rgba(255, 146, 60, 0.6)'
                        }
                    }
                },
                {
                    type: 'line',
                    data: rates,
                    yAxisIndex: 0,
                    showSymbol: false,
                    lineStyle: {
                        color: this.colors.green,
                        width: 2,
                        type: 'dashed'
                    },
                    label: {
                        show: true,
                        position: 'top',
                        color: this.colors.green,
                        fontSize: 11,
                        formatter: '{c}%'
                    }
                }
            ]
        };
    },

    getTrendOption(monthData) {
        const months = Object.keys(monthData);
        const acceptData = months.map(m => monthData[m].accept);
        const resolveData = months.map(m => monthData[m].resolve);
        const rateData = months.map(m => 
            monthData[m].accept > 0 
                ? parseFloat(((monthData[m].resolve / monthData[m].accept) * 100).toFixed(1))
                : 0
        );

        return {
            ...this.getCommonOption(),
            tooltip: {
                trigger: 'axis',
                backgroundColor: 'rgba(13, 32, 61, 0.95)',
                borderColor: this.colors.primary,
                borderWidth: 1,
                textStyle: { color: this.colors.text }
            },
            legend: {
                data: ['受理件数', '化解件数', '化解率'],
                top: 5,
                right: 20,
                textStyle: {
                    color: this.colors.textSecondary,
                    fontSize: 12
                },
                itemWidth: 16,
                itemHeight: 8
            },
            grid: {
                left: 60,
                right: 60,
                top: 50,
                bottom: 30
            },
            xAxis: {
                type: 'category',
                data: months,
                axisLine: {
                    lineStyle: {
                        color: 'rgba(255, 146, 60, 0.3)'
                    }
                },
                axisTick: { show: false },
                axisLabel: {
                    color: this.colors.textMuted,
                    fontSize: 11
                }
            },
            yAxis: [
                {
                    type: 'value',
                    name: '件数',
                    nameTextStyle: {
                        color: this.colors.textMuted,
                        fontSize: 11
                    },
                    axisLine: { show: false },
                    axisTick: { show: false },
                    axisLabel: {
                        color: this.colors.textMuted,
                        fontSize: 11
                    },
                    splitLine: {
                        lineStyle: {
                            color: 'rgba(255, 255, 255, 0.05)',
                            type: 'dashed'
                        }
                    }
                },
                {
                    type: 'value',
                    name: '化解率(%)',
                    nameTextStyle: {
                        color: this.colors.textMuted,
                        fontSize: 11
                    },
                    min: 0,
                    max: 100,
                    axisLine: { show: false },
                    axisTick: { show: false },
                    axisLabel: {
                        color: this.colors.textMuted,
                        fontSize: 11,
                        formatter: '{value}%'
                    },
                    splitLine: { show: false }
                }
            ],
            series: [
                {
                    name: '受理件数',
                    type: 'bar',
                    data: acceptData,
                    barWidth: 10,
                    itemStyle: {
                        borderRadius: [4, 4, 0, 0],
                        color: {
                            type: 'linear',
                            x: 0, y: 0, x2: 0, y2: 1,
                            colorStops: [
                                { offset: 0, color: 'rgba(77, 166, 255, 0.8)' },
                                { offset: 1, color: 'rgba(77, 166, 255, 0.2)' }
                            ]
                        }
                    }
                },
                {
                    name: '化解件数',
                    type: 'bar',
                    data: resolveData,
                    barWidth: 10,
                    itemStyle: {
                        borderRadius: [4, 4, 0, 0],
                        color: {
                            type: 'linear',
                            x: 0, y: 0, x2: 0, y2: 1,
                            colorStops: [
                                { offset: 0, color: this.colors.primary },
                                { offset: 1, color: 'rgba(255, 146, 60, 0.3)' }
                            ]
                        }
                    }
                },
                {
                    name: '化解率',
                    type: 'line',
                    yAxisIndex: 1,
                    data: rateData,
                    smooth: true,
                    symbol: 'circle',
                    symbolSize: 8,
                    lineStyle: {
                        color: this.colors.green,
                        width: 2
                    },
                    itemStyle: {
                        color: this.colors.green,
                        borderColor: this.colors.green,
                        borderWidth: 2
                    },
                    areaStyle: {
                        color: {
                            type: 'linear',
                            x: 0, y: 0, x2: 0, y2: 1,
                            colorStops: [
                                { offset: 0, color: 'rgba(82, 196, 26, 0.2)' },
                                { offset: 1, color: 'rgba(82, 196, 26, 0)' }
                            ]
                        }
                    }
                }
            ]
        };
    },

    getDurationOption(durationData) {
        const categories = Object.keys(durationData);
        const values = categories.map(c => durationData[c]);
        
        const total = values.reduce((a, b) => a + b, 0);
        const percentages = values.map(v => parseFloat(((v / total) * 100).toFixed(1)));

        return {
            ...this.getCommonOption(),
            tooltip: {
                trigger: 'axis',
                backgroundColor: 'rgba(13, 32, 61, 0.95)',
                borderColor: this.colors.primary,
                borderWidth: 1,
                textStyle: { color: this.colors.text },
                formatter: (params) => {
                    const idx = params[0].dataIndex;
                    return `${categories[idx]}<br/>件数: ${values[idx]}件<br/>占比: ${percentages[idx]}%`;
                },
                axisPointer: {
                    type: 'shadow',
                    shadowStyle: {
                        color: 'rgba(255, 146, 60, 0.1)'
                    }
                }
            },
            grid: {
                left: 60,
                right: 40,
                top: 25,
                bottom: 30
            },
            xAxis: {
                type: 'category',
                data: categories,
                axisLine: {
                    lineStyle: {
                        color: 'rgba(255, 146, 60, 0.3)'
                    }
                },
                axisTick: { show: false },
                axisLabel: {
                    color: this.colors.textMuted,
                    fontSize: 11,
                    rotate: 0
                }
            },
            yAxis: {
                type: 'value',
                axisLine: { show: false },
                axisTick: { show: false },
                axisLabel: {
                    color: this.colors.textMuted,
                    fontSize: 11
                },
                splitLine: {
                    lineStyle: {
                        color: 'rgba(255, 255, 255, 0.05)',
                        type: 'dashed'
                    }
                }
            },
            series: [{
                type: 'bar',
                data: values,
                barWidth: 28,
                itemStyle: {
                    borderRadius: [4, 4, 0, 0],
                    color: (params) => {
                        const colors = [
                            ['#52c41a', '#237804'],
                            ['#13c2c2', '#08979c'],
                            ['#4da6ff', '#096dd9'],
                            ['#ff923c', '#d46b08'],
                            ['#ff4d4f', '#cf1322']
                        ];
                        return {
                            type: 'linear',
                            x: 0, y: 0, x2: 0, y2: 1,
                            colorStops: [
                                { offset: 0, color: colors[params.dataIndex][0] },
                                { offset: 1, color: colors[params.dataIndex][1] }
                            ]
                        };
                    }
                },
                label: {
                    show: true,
                    position: 'top',
                    color: this.colors.primaryLight,
                    fontSize: 12,
                    formatter: (params) => `${values[params.dataIndex]}件`
                },
                emphasis: {
                    itemStyle: {
                        shadowBlur: 15,
                        shadowColor: 'rgba(255, 146, 60, 0.5)'
                    }
                }
            }]
        };
    },

    getDrillTypeOption(typeData) {
        const data = DataGenerator.caseTypes.map((type, index) => ({
            name: type,
            value: typeData[type] || 0,
            itemStyle: { color: this.typeColors[index] }
        }));

        return {
            ...this.getCommonOption(),
            tooltip: {
                trigger: 'item',
                backgroundColor: 'rgba(13, 32, 61, 0.95)',
                borderColor: this.colors.primary,
                borderWidth: 1,
                textStyle: { color: this.colors.text },
                formatter: '{b}: {c}件 ({d}%)'
            },
            legend: {
                orient: 'horizontal',
                bottom: 0,
                textStyle: {
                    color: this.colors.textSecondary,
                    fontSize: 11
                },
                itemWidth: 10,
                itemHeight: 10
            },
            series: [{
                type: 'pie',
                radius: ['35%', '65%'],
                center: ['50%', '45%'],
                data: data,
                label: {
                    show: true,
                    color: this.colors.text,
                    fontSize: 11,
                    formatter: '{b}:{c}'
                },
                itemStyle: {
                    borderColor: 'rgba(10, 22, 40, 0.8)',
                    borderWidth: 2
                }
            }]
        };
    },

    getDrillTrendOption(monthData) {
        const months = Object.keys(monthData);
        const acceptData = months.map(m => monthData[m].accept);
        const resolveData = months.map(m => monthData[m].resolve);

        return {
            ...this.getCommonOption(),
            tooltip: {
                trigger: 'axis',
                backgroundColor: 'rgba(13, 32, 61, 0.95)',
                borderColor: this.colors.primary,
                borderWidth: 1,
                textStyle: { color: this.colors.text }
            },
            legend: {
                data: ['受理', '化解'],
                top: 0,
                right: 10,
                textStyle: {
                    color: this.colors.textSecondary,
                    fontSize: 11
                },
                itemWidth: 12,
                itemHeight: 6
            },
            grid: {
                left: 40,
                right: 20,
                top: 35,
                bottom: 25
            },
            xAxis: {
                type: 'category',
                data: months,
                axisLine: {
                    lineStyle: { color: 'rgba(255, 146, 60, 0.3)' }
                },
                axisTick: { show: false },
                axisLabel: {
                    color: this.colors.textMuted,
                    fontSize: 10
                }
            },
            yAxis: {
                type: 'value',
                axisLine: { show: false },
                axisTick: { show: false },
                axisLabel: {
                    color: this.colors.textMuted,
                    fontSize: 10
                },
                splitLine: {
                    lineStyle: {
                        color: 'rgba(255, 255, 255, 0.05)',
                        type: 'dashed'
                    }
                }
            },
            series: [
                {
                    name: '受理',
                    type: 'line',
                    data: acceptData,
                    smooth: true,
                    symbol: 'circle',
                    symbolSize: 6,
                    lineStyle: { color: this.colors.blue, width: 2 },
                    itemStyle: { color: this.colors.blue },
                    areaStyle: {
                        color: {
                            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
                            colorStops: [
                                { offset: 0, color: 'rgba(77, 166, 255, 0.3)' },
                                { offset: 1, color: 'rgba(77, 166, 255, 0)' }
                            ]
                        }
                    }
                },
                {
                    name: '化解',
                    type: 'line',
                    data: resolveData,
                    smooth: true,
                    symbol: 'circle',
                    symbolSize: 6,
                    lineStyle: { color: this.colors.primary, width: 2 },
                    itemStyle: { color: this.colors.primary },
                    areaStyle: {
                        color: {
                            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
                            colorStops: [
                                { offset: 0, color: 'rgba(255, 146, 60, 0.3)' },
                                { offset: 1, color: 'rgba(255, 146, 60, 0)' }
                            ]
                        }
                    }
                }
            ]
        };
    },

    adjustColor(color, amount) {
        const hex = color.replace('#', '');
        const r = Math.max(0, Math.min(255, parseInt(hex.substr(0, 2), 16) + amount));
        const g = Math.max(0, Math.min(255, parseInt(hex.substr(2, 2), 16) + amount));
        const b = Math.max(0, Math.min(255, parseInt(hex.substr(4, 2), 16) + amount));
        return `rgb(${r}, ${g}, ${b})`;
    }
};