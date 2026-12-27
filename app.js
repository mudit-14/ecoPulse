/* ==========================================================================
   Project EcoPulse â€” Interactive Data, Campus Plan & OpenJarvis Botpress UI
   Apeejay School, Pitampura Â· Class IX-C Â· Mathelete 2K26
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Verified Data from Mathelete 2K26 Presentation (excluding omitted slide)
     ------------------------------------------------------------------------ */
  const ENERGY_DATA = [
    { name: "Tube Lights", qty: "~3â€“4", watts: "20 W", kwhHr: 0.08, kwhDay: 0.48, total: 26.88, color: "#1EB980" },
    { name: "Ceiling Fans", qty: "~2â€“3", watts: "35 W (BLDC)", kwhHr: 0.105, kwhDay: 0.63, total: 35.28, color: "#28A69A" },
    { name: "Wall Fans", qty: "~2", watts: "28 W (BLDC)", kwhHr: 0.056, kwhDay: 0.336, total: 18.816, color: "#0EA5E9" },
    { name: "Smart Board", qty: "1", watts: "~200 W", kwhHr: 0.2, kwhDay: 1.2, total: 67.2, color: "#6366F1" },
    { name: "Room ACs (RACs)", qty: "1", watts: "~2,200 W (5â˜…)", kwhHr: 2.2, kwhDay: 13.2, total: 739.2, color: "#F59E0B", highlight: true },
    { name: "Miscellaneous", qty: "â€”", watts: "Campus load", kwhHr: null, kwhDay: null, total: 200, color: "#64748B" },
  ];
  const ENERGY_TOTAL = ENERGY_DATA.reduce((sum, row) => sum + row.total, 0); // 1087.376 kWh/day

  // CSIRâ€“NEERI & Pondicherry University (Env. Eng. & Mgmt. J., 2019)
  const WASTE_DATA = [
    { label: "Organic / Food", pct: 39, color: "#156082", note: "Compostable in the Oxygen Oasis" },
    { label: "Paper", pct: 33, color: "#E97132", note: "Recyclable & double-sided reuse" },
    { label: "Silt / Mud / Soil", pct: 11, color: "#0F9ED5", note: "Returned to planters & grounds" },
    { label: "Plastic", pct: 8, color: "#196B24", note: "~7,600 kg/yr benchmark target" },
    { label: "Other", pct: 4, color: "#994715", note: "Minimized through audits" },
    { label: "Clinical / Sanitary", pct: 2, color: "#A02B93", note: "Safe closed-bin disposal" },
    { label: "Glass / Metal / Wood / Textile", pct: 2, color: "#4EA72E", note: "Dry recyclable recovery" },
    { label: "E-waste", pct: 1, color: "#0D3A4E", note: "Authorized collection drive" },
  ];

  // Class IX-C Mindfulness Survey (n = 20)
  const SURVEY_DATA = [
    { label: "Reading", count: 12, pct: 60, color: "#3B6EA5" },
    { label: "Meditation", count: 6, pct: 30, color: "#F08C2E" },
    { label: "Yoga", count: 2, pct: 10, color: "#DE5656" },
  ];

  // 8-Zone Eco-Friendly Campus Plan (Slide 11 legend)
  const CAMPUS_ZONES = [
    { id: 1, title: "Green Corner (Oxygen Oasis)", desc: "South-west corner with compost, herb beds, and 3-bin waste sorting.", color: "#4ade80" },
    { id: 2, title: "Rooftop Solar Arrays", desc: "Clean solar generation extended across every academic wing block.", color: "#fbbf24" },
    { id: 3, title: "Rainwater Harvesting Pits", desc: "Three strategic recharge pits capturing seasonal monsoon runoff.", color: "#38bdf8" },
    { id: 4, title: "Permeable Paving", desc: "Plaza & drop-off zone surfaces allowing natural groundwater recharge.", color: "#facc15" },
    { id: 5, title: "Tree & Bio-Swale Belt", desc: "North perimeter green barrier along Road No. 42 absorbing dust & runoff.", color: "#34d399" },
    { id: 6, title: "Miyawaki Mini-Forest", desc: "Dense native micro-forest in the NW corner boosting campus biodiversity.", color: "#22c55e" },
    { id: 7, title: "Cycle Racks & EV Charging", desc: "Active mobility racks and EV school bus charging near the main gate.", color: "#67e8f9" },
    { id: 8, title: "Greywater Recycling", desc: "Treated non-drinking water looped directly to campus garden beds.", color: "#60a5fa" },
  ];

  // Team EcoPulse â€” verified portrait mapping from Slide 3
  const TEAM = [
    { name: "Mudit Arora", role: "AI Solution Designer", img: "assets/team/mudit-arora.png" },
    { name: "Anshveer Goyal", role: "Budget Planner", img: "assets/team/anshveer-goyal.jpeg" },
    { name: "Aadya Gupta", role: "Presenter & Evaluator", img: "assets/team/aadya-gupta.jpeg" },
    { name: "Paras Jain", role: "Green Geometry Designer", img: "assets/team/paras-jain.jpeg" },
    { name: "Akshar Aggarwal", role: "Energy Mathematician", img: "assets/team/akshar-aggarwal.png" },
    { name: "Kavisha Chandra", role: "Data Visualisation Expert", img: "assets/team/kavisha-chandra.jpeg" },
    { name: "Anvi Goyal", role: "Water Analyst", img: "assets/team/anvi-goyal.png" },
    { name: "Aradhya Gupta", role: "AI Climate Coordinator", img: "assets/team/aradhya-gupta.jpeg" },
    { name: "Avika Mohan", role: "Waste Expert", img: "assets/team/avika-mohan.jpeg" },
    { name: "Vidhi Jain", role: "Mindfulness Ambassador", img: "assets/team/vidhi-jain.jpeg" },
  ];

  const STORAGE_KEY = "ecopulse_bp_config_v1";

  /* ------------------------------------------------------------------------
     2. Utility helpers
     ------------------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const fmt = (n, d = 0) =>
    Number(n).toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[ch]));
  }

  /* ------------------------------------------------------------------------
     3. Header, Scroll Progress, Mobile Nav & Reveal Animations
     ------------------------------------------------------------------------ */
  function initChrome() {
    const header = $("#siteHeader");
    const progress = $("#scrollProgress");
    const navToggle = $("#navToggle");
    const navLinks = $("#navLinks");
    const links = $$(".nav-links a");
    const sections = links.map((a) => $(a.getAttribute("href"))).filter(Boolean);

    const onScroll = () => {
      const y = window.scrollY;
      header.classList.toggle("scrolled", y > 36);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = max > 0 ? `${(y / max) * 100}%` : "0%";

      let activeId = "";
      for (const sec of sections) {
        if (sec.getBoundingClientRect().top <= 140) activeId = sec.id;
      }
      links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${activeId}`));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    navToggle.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(open));
    });
    links.forEach((a) => a.addEventListener("click", () => {
      navLinks.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    }));

    // Reveal observer
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    $$(".reveal").forEach((el) => io.observe(el));

    // Animate hero counters gently
    $$("[data-count]").forEach((el) => {
      const target = parseFloat(el.dataset.count);
      const decimals = parseInt(el.dataset.decimals || "0", 10);
      const unitEl = el.querySelector(".stat-unit");
      const unitHtml = unitEl ? unitEl.outerHTML : "";
      const start = performance.now();
      const duration = 1200;
      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const val = target * eased;
        el.innerHTML = `${fmt(val, decimals)}${unitHtml}`;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  /* ------------------------------------------------------------------------
     4. Energy Table & Horizontal Bar Chart
     ------------------------------------------------------------------------ */
  function initEnergy() {
    const tbody = $("#energyTableBody");
    tbody.innerHTML = ENERGY_DATA.map((row) => `
      <tr class="${row.highlight ? "row-highlight" : ""}">
        <td><strong>${escapeHtml(row.name)}</strong></td>
        <td class="num">${escapeHtml(row.qty)}</td>
        <td class="num">${escapeHtml(row.watts)}</td>
        <td class="num">${row.kwhHr !== null ? row.kwhHr : "â€”"}</td>
        <td class="num">${row.kwhDay !== null ? row.kwhDay : "â€”"}</td>
        <td class="num"><strong>${fmt(row.total, row.total % 1 === 0 ? 0 : 2)}</strong></td>
      </tr>
    `).join("");

    const chart = $("#energyBarChart");
    const maxVal = Math.max(...ENERGY_DATA.map((d) => d.total));
    const sorted = [...ENERGY_DATA].sort((a, b) => b.total - a.total);
    chart.innerHTML = sorted.map((row) => {
      const share = ((row.total / ENERGY_TOTAL) * 100).toFixed(1);
      const width = (row.total / maxVal) * 100;
      return `
        <div class="bar-row" title="${escapeHtml(row.name)}: ${row.total} kWh/day (${share}%)">
          <div class="bar-meta">
            <span>${escapeHtml(row.name)}</span>
            <span>${fmt(row.total, 1)} kWh Â· ${share}%</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${width}%; background:${row.color};"></div>
          </div>
        </div>
      `;
    }).join("");
  }

  /* ------------------------------------------------------------------------
     5. Mathematical Modelling Interactive Decay Chart (Slide 6)
     ------------------------------------------------------------------------ */
  function initDecayModel() {
    let view = "both";
    const dailyInput = $("#modelDailyRate");
    const annualInput = $("#modelAnnualRate");
    const yearsInput = $("#modelYears");
    const wrap = $("#decayChart");

    const render = () => {
      const rPct = parseFloat(dailyInput.value);
      const r = rPct / 100;
      const aPct = parseFloat(annualInput.value);
      const a = aPct / 100;
      const years = parseInt(yearsInput.value, 10);

      $("#modelDailyRateVal").textContent = `${rPct.toFixed(2)}%`;
      $("#modelAnnualRateVal").textContent = `${aPct}%`;
      $("#modelYearsVal").textContent = `${years} yrs`;

      // Chart coordinate space (echoes Slide 6's clean cream chart aesthetic)
      const W = 640, H = 300;
      const pad = { l: 50, r: 22, t: 22, b: 38 };
      const cw = W - pad.l - pad.r;
      const ch = H - pad.t - pad.b;
      const E0 = 430; // normalized index matching Slide 6 visual scale (0â€“600)
      const yMax = 600;
      const xPos = (yr) => pad.l + (yr / years) * cw;
      const yPos = (val) => pad.t + ch - (val / yMax) * ch;

      let grid = "";
      for (let v = 0; v <= 600; v += 100) {
        const y = yPos(v);
        grid += `
          <line x1="${pad.l}" y1="${y}" x2="${W - pad.r}" y2="${y}" stroke="rgba(14,38,41,0.1)" stroke-width="1"/>
          <text x="${pad.l - 10}" y="${y + 4}" text-anchor="end" fill="#3a595c" font-size="11" font-family="JetBrains Mono, monospace">${v}</text>
        `;
      }
      for (let yr = 0; yr <= years; yr++) {
        const x = xPos(yr);
        grid += `<text x="${x}" y="${H - 14}" text-anchor="middle" fill="#3a595c" font-size="11" font-family="JetBrains Mono, monospace">Y${yr}</text>`;
      }

      // Annual step bars
      let stepsSvg = "";
      if (view === "both" || view === "annual") {
        for (let yr = 0; yr < years; yr++) {
          const val = E0 * Math.pow(1 - a, yr);
          const x1 = xPos(yr) + 3;
          const x2 = xPos(yr + 1) - 3;
          const y = yPos(val);
          stepsSvg += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#0e3b3f" stroke-width="5" stroke-linecap="round"/>`;
        }
      }

      // Smooth daily exponential decay curve (220 school days/yr or 365 calendar days/yr)
      let curveSvg = "";
      if (view === "both" || view === "daily") {
        const pts = [];
        const samples = 100;
        for (let i = 0; i <= samples; i++) {
          const yr = (i / samples) * years;
          const days = yr * 365;
          const val = E0 * Math.pow(1 - r, days);
          pts.push(`${xPos(yr).toFixed(1)},${yPos(val).toFixed(1)}`);
        }
        curveSvg = `<polyline points="${pts.join(" ")}" fill="none" stroke="#b91c1c" stroke-width="3.6" stroke-linecap="round"/>`;
      }

      wrap.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Comparison of daily exponential decay and annual step reduction">
          ${grid}
          <line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${H - pad.b}" stroke="#0e2629" stroke-width="1.5"/>
          ${stepsSvg}
          ${curveSvg}
          <g transform="translate(${W - 230}, 16)">
            <line x1="0" y1="6" x2="18" y2="6" stroke="#b91c1c" stroke-width="3.5" stroke-linecap="round"/>
            <text x="24" y="10" font-size="11" fill="#0d2326" font-weight="600">${rPct.toFixed(2)}% less daily</text>
            <line x1="115" y1="6" x2="133" y2="6" stroke="#0e3b3f" stroke-width="4.5" stroke-linecap="round"/>
            <text x="139" y="10" font-size="11" fill="#0d2326" font-weight="600">${aPct}% / yr</text>
          </g>
        </svg>
      `;

      // Readouts (normalized + actual Apeejay school 1087.376 kWh/day baseline)
      const dailyEndFrac = Math.pow(1 - r, years * 365);
      const annualEndFrac = Math.pow(1 - a, years);
      $("#readoutDailyEnd").textContent = `${(dailyEndFrac * 100).toFixed(1)}% left`;
      $("#readoutAnnualEnd").textContent = `${(annualEndFrac * 100).toFixed(1)}% left`;

      const schoolDays = 220;
      const baselineTotal = ENERGY_TOTAL * schoolDays * years;
      let usedAnnual = 0;
      for (let yr = 0; yr < years; yr++) {
        usedAnnual += ENERGY_TOTAL * Math.pow(1 - a, yr) * schoolDays;
      }
      const savedKwh = baselineTotal - usedAnnual;
      $("#readoutSchoolSaved").textContent = `${fmt(savedKwh, 0)} kWh (${(savedKwh / 1e6).toFixed(2)}M)`;
    };

    $$(".model-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        $$(".model-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        view = btn.dataset.modelView;
        render();
      });
    });

    [dailyInput, annualInput, yearsInput].forEach((inp) => inp.addEventListener("input", render));
    render();
  }

  /* ------------------------------------------------------------------------
     6. SVG Donut Helper (Waste + Mindfulness Survey)
     ------------------------------------------------------------------------ */
  function buildDonut(container, legendContainer, data, centerTitle, centerSub) {
    const size = 220, cx = 110, cy = 110, r = 76, stroke = 34;
    const C = 2 * Math.PI * r;
    let offset = 0;

    const slices = data.map((d, i) => {
      const len = (d.pct / 100) * C;
      const svg = `
        <circle class="donut-slice" data-idx="${i}"
          cx="${cx}" cy="${cy}" r="${r}" fill="none"
          stroke="${d.color}" stroke-width="${stroke}"
          stroke-dasharray="${len} ${C - len}"
          stroke-dashoffset="${-offset}"
          transform="rotate(-90 ${cx} ${cy})" />
      `;
      offset += len;
      return svg;
    }).join("");

    container.innerHTML = `
      <svg viewBox="0 0 ${size} ${size}">
        ${slices}
        <text class="donut-main" x="${cx}" y="${cy - 4}" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="26" font-weight="700" fill="#0d2326">${escapeHtml(centerTitle)}</text>
        <text class="donut-sub" x="${cx}" y="${cy + 16}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#5a787c">${escapeHtml(centerSub)}</text>
      </svg>
    `;

    const mainText = container.querySelector(".donut-main");
    const subText = container.querySelector(".donut-sub");

    const highlight = (idx) => {
      if (idx === null) {
        mainText.textContent = centerTitle;
        subText.textContent = centerSub;
        if (legendContainer) $$(".legend-row", legendContainer).forEach((el) => el.classList.remove("active"));
        return;
      }
      const item = data[idx];
      mainText.textContent = `${item.pct}%`;
      subText.textContent = item.label.length > 16 ? item.label.slice(0, 15) + "â€¦" : item.label;
      if (legendContainer) {
        $$(".legend-row", legendContainer).forEach((el, i) => el.classList.toggle("active", i === idx));
      }
    };

    $$(".donut-slice", container).forEach((el) => {
      const idx = parseInt(el.dataset.idx, 10);
      el.addEventListener("mouseenter", () => highlight(idx));
      el.addEventListener("mouseleave", () => highlight(null));
    });

    if (legendContainer) {
      legendContainer.innerHTML = data.map((d, i) => `
        <div class="legend-row" data-idx="${i}" title="${escapeHtml(d.note || "")}">
          <span class="legend-left">
            <span class="legend-swatch" style="background:${d.color}"></span>
            <span>${escapeHtml(d.label)}</span>
          </span>
          <span class="legend-pct">${d.pct}%</span>
        </div>
      `).join("");
      $$(".legend-row", legendContainer).forEach((row) => {
        const idx = parseInt(row.dataset.idx, 10);
        row.addEventListener("mouseenter", () => highlight(idx));
        row.addEventListener("mouseleave", () => highlight(null));
      });
    }
  }

  function initWasteAndMindfulness() {
    buildDonut($("#wasteDonut"), $("#wasteLegend"), WASTE_DATA, "80%", "divertible");
    buildDonut($("#mindfulnessDonut"), null, SURVEY_DATA, "n = 20", "IX-C Survey");

    const bars = $("#surveyBars");
    bars.innerHTML = SURVEY_DATA.map((d) => `
      <div class="bar-row">
        <div class="bar-meta">
          <span>${escapeHtml(d.label)}</span>
          <span>${d.count} students Â· ${d.pct}%</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${d.pct}%; background:${d.color};"></div>
        </div>
      </div>
    `).join("");
  }

  /* ------------------------------------------------------------------------
     7. Rainwater Calculator & Formula Lab
     ------------------------------------------------------------------------ */
  function initCalculators() {
    // Rainwater Harvesting
    const calcRain = () => {
      const area = Math.max(0, parseFloat($("#rwArea").value) || 0);
      const rainMm = Math.max(0, parseFloat($("#rwRain").value) || 0);
      const factor = parseFloat($("#rwFactor").value) || 0.85;
      // 1 mm rain on 1 mÂ² = 1 litre
      const litres = area * rainMm * factor;
      const pctGoal = (litres / 560000) * 100;
      $("#rwResult").textContent = `${fmt(litres, 0)} L`;
      $("#rwGoalRatio").textContent = `${fmt(pctGoal, 0)}% of our 560K L/yr target`;
    };
    ["#rwArea", "#rwRain", "#rwFactor"].forEach((id) => $(id).addEventListener("input", calcRain));
    calcRain();

    // Formula Lab tabs
    $$(".lab-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        $$(".lab-tab").forEach((t) => {
          t.classList.remove("active");
          t.setAttribute("aria-selected", "false");
        });
        $$(".lab-panel").forEach((p) => p.classList.remove("active"));
        tab.classList.add("active");
        tab.setAttribute("aria-selected", "true");
        $(`#lab-${tab.dataset.lab}`).classList.add("active");
      });
    });

    const calcEnergy = () => {
      const oldW = parseFloat($("#fOldW").value) || 0;
      const newW = parseFloat($("#fNewW").value) || 0;
      const hrs = parseFloat($("#fHours").value) || 0;
      const savedUnit = ((oldW - newW) * hrs) / 1000;
      $("#fEnergyEq").textContent = `(${fmt(oldW)} âˆ’ ${fmt(newW)}) Ã— ${fmt(hrs)} Ã· 1,000`;
      $("#fEnergyOut").textContent = `${fmt(savedUnit, 2)} kWh / unit Â· ${fmt(savedUnit * 56, 1)} kWh / 56 rooms`;
    };
    const calcWaste = () => {
      const rec = parseFloat($("#fRecycled").value) || 0;
      const tot = Math.max(1, parseFloat($("#fTotalWaste").value) || 1);
      const rate = (rec / tot) * 100;
      $("#fWasteEq").textContent = `(${fmt(rec)} Ã· ${fmt(tot)}) Ã— 100`;
      $("#fWasteOut").textContent = `${fmt(rate, 1)}% Diversion Rate`;
    };
    const calcWater = () => {
      const base = parseFloat($("#fBaseWater").value) || 0;
      const next = parseFloat($("#fNewWater").value) || 0;
      const saved = base - next;
      const pct = base > 0 ? (saved / base) * 100 : 0;
      $("#fWaterEq").textContent = `${fmt(base)} âˆ’ ${fmt(next)}`;
      $("#fWaterOut").textContent = `${fmt(saved, 0)} L Saved (${fmt(pct, 1)}% cut)`;
    };

    ["#fOldW", "#fNewW", "#fHours"].forEach((id) => $(id).addEventListener("input", calcEnergy));
    ["#fRecycled", "#fTotalWaste"].forEach((id) => $(id).addEventListener("input", calcWaste));
    ["#fBaseWater", "#fNewWater"].forEach((id) => $(id).addEventListener("input", calcWater));
    calcEnergy(); calcWaste(); calcWater();
  }

  /* ------------------------------------------------------------------------
     8. Blueprint Comparator & 8 Campus Zones
     ------------------------------------------------------------------------ */
  function initCampusPlan() {
    const stage = $("#compareStage");
    const beforeWrap = $("#compareBeforeWrap");
    const handle = $("#compareHandle");
    let pos = 50;
    let dragging = false;

    const setPos = (pct) => {
      pos = Math.max(0, Math.min(100, pct));
      beforeWrap.style.clipPath = `inset(0 ${100 - pos}% 0 0)`;
      handle.style.left = `${pos}%`;
      handle.setAttribute("aria-valuenow", String(Math.round(pos)));
    };

    const setMode = (mode) => {
      $$(".bp-mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.bpMode === mode));
      if (mode === "before") {
        setPos(100);
        handle.style.opacity = "0";
      } else if (mode === "after") {
        setPos(0);
        handle.style.opacity = "0";
      } else {
        setPos(50);
        handle.style.opacity = "1";
      }
    };

    const moveFromClientX = (clientX) => {
      const rect = stage.getBoundingClientRect();
      const pct = ((clientX - rect.left) / rect.width) * 100;
      handle.style.opacity = "1";
      $$(".bp-mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.bpMode === "compare"));
      setPos(pct);
    };

    handle.addEventListener("pointerdown", (e) => {
      dragging = true;
      handle.setPointerCapture(e.pointerId);
    });
    window.addEventListener("pointermove", (e) => {
      if (dragging) moveFromClientX(e.clientX);
    });
    window.addEventListener("pointerup", () => { dragging = false; });
    stage.addEventListener("click", (e) => {
      if (e.target.closest(".compare-handle")) return;
      moveFromClientX(e.clientX);
    });
    handle.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") setPos(pos - 5);
      if (e.key === "ArrowRight") setPos(pos + 5);
    });
    $$(".bp-mode-btn").forEach((btn) => btn.addEventListener("click", () => setMode(btn.dataset.bpMode)));
    setPos(50);

    // 8 Interactive Zones
    const grid = $("#zonesGrid");
    grid.innerHTML = CAMPUS_ZONES.map((z) => `
      <button type="button" class="zone-card" data-zone="${z.id}">
        <span class="zone-num" style="background:${z.color}">${z.id}</span>
        <span>
          <strong>${escapeHtml(z.title)}</strong>
          <span>${escapeHtml(z.desc)}</span>
        </span>
      </button>
    `).join("");

    $$(".zone-card", grid).forEach((card) => {
      card.addEventListener("click", () => {
        $$(".zone-card", grid).forEach((c) => c.classList.remove("active"));
        card.classList.add("active");
        setMode("after");
      });
    });
  }

  /* ------------------------------------------------------------------------
     9. Team Roster (10 Verified Portraits)
     ------------------------------------------------------------------------ */
  function initTeam() {
    $("#teamGrid").innerHTML = TEAM.map((member) => `
      <article class="team-card">
        <div class="team-photo-wrap">
          <img src="${escapeHtml(member.img)}" alt="${escapeHtml(member.name)} â€” ${escapeHtml(member.role)}" loading="lazy" />
        </div>
        <div class="team-info">
          <h3>${escapeHtml(member.name)}</h3>
          <p>${escapeHtml(member.role)}</p>
        </div>
      </article>
    `).join("");
  }


  /* ------------------------------------------------------------------------
     10. Keyboard Shortcut to Open Dedicated Jarvis AI Page
     ------------------------------------------------------------------------ */
  function initShortcuts() {
    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        window.location.href = "jarvis.html";
      }
    });
  }

  /* ------------------------------------------------------------------------
     Boot All Modules
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initChrome();
    initEnergy();
    initDecayModel();
    initWasteAndMindfulness();
    initCalculators();
    initCampusPlan();
    initTeam();
    initShortcuts();
  });
})();
