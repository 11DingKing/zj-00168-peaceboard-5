const DataGenerator = {
  districts: [
    "朝阳区",
    "海淀区",
    "西城区",
    "东城区",
    "丰台区",
    "通州区",
    "昌平区",
    "大兴区",
    "顺义区",
    "石景山区",
  ],

  caseTypes: ["家庭婚姻", "邻里关系", "经济纠纷", "政策办理", "物业服务"],

  caseTypeColors: ["#ff923c", "#4da6ff", "#52c41a", "#13c2c2", "#9254de"],

  resolutionMethods: ["人民调解", "法律援助", "心理疏导", "跨部门协同"],

  resolutionMethodColors: ["#ff923c", "#4da6ff", "#52c41a", "#9254de"],

  statuses: ["已化解", "处理中", "待受理"],

  persons: [
    "张伟",
    "李娜",
    "王芳",
    "刘强",
    "陈静",
    "杨华",
    "赵明",
    "黄丽",
    "周杰",
    "吴敏",
    "郑涛",
    "孙燕",
  ],

  caseTemplates: [
    { type: "家庭婚姻", text: "夫妻财产分割纠纷，经调解达成协议" },
    { type: "家庭婚姻", text: "老人赡养问题协调成功" },
    { type: "家庭婚姻", text: "离婚后子女抚养权纠纷化解" },
    { type: "邻里关系", text: "楼上楼下噪音扰民问题圆满解决" },
    { type: "邻里关系", text: "楼道杂物堆放引发的纠纷调解" },
    { type: "邻里关系", text: "装修施工扰民争议处理完毕" },
    { type: "邻里关系", text: "宠物扰民纠纷协商解决" },
    { type: "经济纠纷", text: "民间借贷纠纷成功调解" },
    { type: "经济纠纷", text: "商户租赁合同纠纷化解" },
    { type: "经济纠纷", text: "装修工程款支付争议解决" },
    { type: "经济纠纷", text: "消费者权益保护纠纷处理" },
    { type: "政策办理", text: "社保补缴政策咨询及办理指导" },
    { type: "政策办理", text: "公租房申请流程协助办理" },
    { type: "政策办理", text: "低保资格认定政策解答" },
    { type: "政策办理", text: "高龄补贴申请材料指导" },
    { type: "物业服务", text: "物业费收取标准争议调解" },
    { type: "物业服务", text: "小区公共设施维修问题协调" },
    { type: "物业服务", text: "停车位管理纠纷化解" },
    { type: "物业服务", text: "物业公司服务质量投诉处理" },
  ],

  random(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  },

  randomFloat(min, max, decimals = 1) {
    return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
  },

  pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  },

  formatDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  },

  formatDateTime(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    const h = String(date.getHours()).padStart(2, "0");
    const mi = String(date.getMinutes()).padStart(2, "0");
    return `${y}-${m}-${d} ${h}:${mi}`;
  },

  generateMonthLabels(count, isYear = true) {
    const labels = [];
    const now = new Date();
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(now);
      if (isYear) {
        d.setMonth(d.getMonth() - i);
        labels.push(`${d.getMonth() + 1}月`);
      } else {
        d.setDate(d.getDate() - i * 3);
        labels.push(`${d.getMonth() + 1}/${d.getDate()}`);
      }
    }
    return labels;
  },

  findNearestMonthLabel(acceptDate, months, isYear) {
    if (isYear) {
      return `${acceptDate.getMonth() + 1}月`;
    }

    const caseTime = acceptDate.getTime();
    let nearestLabel = months[0];
    let minDiff = Infinity;

    const now = new Date();
    for (let i = 0; i < months.length; i++) {
      const labelParts = months[i].split("/");
      const labelMonth = parseInt(labelParts[0]) - 1;
      const labelDay = parseInt(labelParts[1]);

      const labelDate = new Date(now);
      labelDate.setMonth(labelMonth);
      labelDate.setDate(labelDay);
      labelDate.setHours(0, 0, 0, 0);

      const diff = Math.abs(caseTime - labelDate.getTime());
      if (diff < minDiff) {
        minDiff = diff;
        nearestLabel = months[i];
      }
    }

    return nearestLabel;
  },

  generateCases(district, count, startDaysAgo = 365) {
    const cases = [];
    const now = new Date();

    for (let i = 0; i < count; i++) {
      const daysAgo = this.random(1, startDaysAgo);
      const acceptDate = new Date(now);
      acceptDate.setDate(acceptDate.getDate() - daysAgo);

      const durationDays = this.random(1, 30);
      const finishDate = new Date(acceptDate);
      finishDate.setDate(finishDate.getDate() + durationDays);

      const isResolved = Math.random() > 0.08;
      const isProcessing = !isResolved && Math.random() > 0.5;

      let status = "已化解";
      if (!isResolved) {
        status = isProcessing ? "处理中" : "待受理";
      }

      const template = this.pick(
        this.caseTemplates.filter((t) => t.type !== undefined),
      );
      const type = template.type || this.pick(this.caseTypes);
      const crossDept = Math.random() > 0.7;
      const resolutionMethod = crossDept
        ? "跨部门协同"
        : this.pick(this.resolutionMethods.filter((m) => m !== "跨部门协同"));

      cases.push({
        id: `ZZ${district.substr(0, 2)}${String(i + 1).padStart(5, "0")}`,
        type: type,
        acceptDate: this.formatDateTime(acceptDate),
        finishDate: status === "已化解" ? this.formatDateTime(finishDate) : "-",
        status: status,
        duration:
          status === "已化解"
            ? durationDays
            : isProcessing
              ? this.random(1, 15)
              : 0,
        person: this.pick(this.persons),
        crossDept: crossDept,
        resolutionMethod: resolutionMethod,
        description: template.text,
        district: district,
        satisfaction: isResolved ? this.random(85, 100) : 0,
      });
    }

    return cases.sort(
      (a, b) => new Date(b.acceptDate) - new Date(a.acceptDate),
    );
  },

  generateDistrictData(period = "year") {
    const self = this;
    const isYear = period === "year";
    const monthCount = isYear ? 12 : 10;
    const months = this.generateMonthLabels(monthCount, isYear);

    const districtStats = this.districts.map((district) => {
      const caseCount = isYear ? this.random(800, 2500) : this.random(60, 220);
      const cases = this.generateCases(district, caseCount, isYear ? 365 : 30);

      const typeStats = {};
      this.caseTypes.forEach((t) => (typeStats[t] = 0));

      const monthStats = {};
      months.forEach((m) => {
        monthStats[m] = { accept: 0, resolve: 0 };
      });

      const durationStats = {
        "1-3天": 0,
        "4-7天": 0,
        "8-15天": 0,
        "16-30天": 0,
        "30天以上": 0,
      };

      const resolutionStats = {};
      this.resolutionMethods.forEach((m) => {
        resolutionStats[m] = { total: 0, resolved: 0 };
      });

      let resolved = 0;
      let crossDeptCount = 0;
      let totalSatisfaction = 0;
      let satisfiedCount = 0;
      let totalDuration = 0;
      let resolvedWithDuration = 0;

      cases.forEach((c) => {
        typeStats[c.type]++;

        if (resolutionStats[c.resolutionMethod]) {
          resolutionStats[c.resolutionMethod].total++;
          if (c.status === "已化解") {
            resolutionStats[c.resolutionMethod].resolved++;
          }
        }

        if (c.status === "已化解") {
          resolved++;
          totalDuration += c.duration;
          resolvedWithDuration++;
          if (c.duration <= 3) durationStats["1-3天"]++;
          else if (c.duration <= 7) durationStats["4-7天"]++;
          else if (c.duration <= 15) durationStats["8-15天"]++;
          else if (c.duration <= 30) durationStats["16-30天"]++;
          else durationStats["30天以上"]++;
        }

        if (c.crossDept) crossDeptCount++;

        if (c.satisfaction > 0) {
          totalSatisfaction += c.satisfaction;
          satisfiedCount++;
        }

        const acceptDate = new Date(c.acceptDate);
        const monthKey = self.findNearestMonthLabel(acceptDate, months, isYear);

        if (monthStats[monthKey]) {
          monthStats[monthKey].accept++;
          if (c.status === "已化解") {
            monthStats[monthKey].resolve++;
          }
        }
      });

      const resolveRate =
        resolved > 0
          ? parseFloat(((resolved / caseCount) * 100).toFixed(1))
          : 0;
      const avgSatisfaction =
        satisfiedCount > 0
          ? parseFloat((totalSatisfaction / satisfiedCount).toFixed(1))
          : 92;
      const avgDuration =
        resolvedWithDuration > 0
          ? parseFloat((totalDuration / resolvedWithDuration).toFixed(1))
          : 0;

      return {
        name: district,
        total: caseCount,
        resolved: resolved,
        resolveRate: resolveRate,
        crossDept: crossDeptCount,
        satisfaction: avgSatisfaction,
        avgDuration: avgDuration,
        typeStats: typeStats,
        monthStats: monthStats,
        durationStats: durationStats,
        resolutionStats: resolutionStats,
        cases: cases,
      };
    });

    return {
      period: period,
      months: months,
      districts: districtStats,
    };
  },

  generateSummary(data) {
    let total = 0;
    let resolved = 0;
    let crossDept = 0;
    let totalSatisfaction = 0;
    let districtCount = 0;

    const typeTotal = {};
    this.caseTypes.forEach((t) => (typeTotal[t] = 0));

    const monthTotal = {};
    data.months.forEach((m) => {
      monthTotal[m] = { accept: 0, resolve: 0 };
    });

    const durationTotal = {
      "1-3天": 0,
      "4-7天": 0,
      "8-15天": 0,
      "16-30天": 0,
      "30天以上": 0,
    };

    const resolutionTotal = {};
    this.resolutionMethods.forEach((m) => {
      resolutionTotal[m] = { total: 0, resolved: 0 };
    });

    data.districts.forEach((d) => {
      total += d.total;
      resolved += d.resolved;
      crossDept += d.crossDept;
      totalSatisfaction += d.satisfaction;
      districtCount++;

      this.caseTypes.forEach((t) => {
        typeTotal[t] += d.typeStats[t];
      });

      data.months.forEach((m) => {
        monthTotal[m].accept += d.monthStats[m].accept;
        monthTotal[m].resolve += d.monthStats[m].resolve;
      });

      Object.keys(durationTotal).forEach((k) => {
        durationTotal[k] += d.durationStats[k];
      });

      this.resolutionMethods.forEach((m) => {
        if (d.resolutionStats && d.resolutionStats[m]) {
          resolutionTotal[m].total += d.resolutionStats[m].total;
          resolutionTotal[m].resolved += d.resolutionStats[m].resolved;
        }
      });
    });

    return {
      totalCases: total,
      resolveRate: parseFloat(((resolved / total) * 100).toFixed(1)),
      crossDept: crossDept,
      satisfaction: parseFloat((totalSatisfaction / districtCount).toFixed(1)),
      typeTotal: typeTotal,
      monthTotal: monthTotal,
      durationTotal: durationTotal,
      resolutionTotal: resolutionTotal,
      districtRanking: [...data.districts].sort(
        (a, b) => b.resolved - a.resolved,
      ),
    };
  },

  generateSummaryForDistrict(data, districtName) {
    const self = this;
    const districtData = data.districts.find((d) => d.name === districtName);
    if (!districtData) {
      return this.generateSummary(data);
    }

    return {
      totalCases: districtData.total,
      resolveRate: districtData.resolveRate,
      crossDept: districtData.crossDept,
      satisfaction: districtData.satisfaction,
      typeTotal: districtData.typeStats,
      monthTotal: districtData.monthStats,
      durationTotal: districtData.durationStats,
      resolutionTotal: districtData.resolutionStats,
      districtRanking: [...data.districts].sort(
        (a, b) => b.resolved - a.resolved,
      ),
    };
  },

  generateCaseExamples() {
    const caseList = [];

    for (let i = 0; i < 15; i++) {
      const template = this.pick(this.caseTemplates);
      const district = this.pick(this.districts);
      const daysAgo = this.random(3, 60);
      const date = new Date();
      date.setDate(date.getDate() - daysAgo);

      caseList.push({
        id: i + 1,
        district: district,
        type: template.type,
        text: template.text,
        date: this.formatDate(date),
        result: "成功化解",
      });
    }

    return caseList;
  },

  generateAll() {
    const yearData = this.generateDistrictData("year");
    const monthData = this.generateDistrictData("month");
    const cases = this.generateCaseExamples();

    return {
      year: yearData,
      month: monthData,
      cases: cases,
      generatedAt: new Date().toISOString(),
    };
  },
};
