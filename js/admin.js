/* ==========================================================
   admin.js — autentikasi & CRUD dashboard admin terhubung MySQL
   ========================================================== */
(function () {
  const TOKEN_KEY = "chelsea_admin_token";
  const USER_KEY = "chelsea_admin_user";
  const page = document.body.dataset.adminPage;

  /* ---------- LOGIN PAGE ---------- */
  if (page === "login") {
    if (sessionStorage.getItem(TOKEN_KEY)) {
      window.location.replace("../pages/admin.html");
      return;
    }

    const form = document.getElementById("loginForm");
    const userInput = document.getElementById("username");
    const passInput = document.getElementById("password");
    const errorBox = document.getElementById("loginError");
    const togglePw = document.getElementById("togglePw");

    if (togglePw && passInput) {
      togglePw.addEventListener("click", () => {
        const isHidden = passInput.type === "password";
        passInput.type = isHidden ? "text" : "password";
        togglePw.textContent = isHidden ? "Hide" : "Show";
      });
    }

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        errorBox.classList.remove("show");
        const username = userInput.value.trim();
        const password = passInput.value;

        try {
          const res = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password }),
          });
          const ct = res.headers.get("content-type") || "";
          if (!ct.includes("application/json")) {
            throw new Error(
              "API tidak ditemukan. Pastikan server berjalan (`npm start`) dan buka lewat http://localhost:3000/loginadmin/ (bukan Live Server)."
            );
          }
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || "Login gagal.");
          }
          sessionStorage.setItem(TOKEN_KEY, data.token);
          sessionStorage.setItem(USER_KEY, data.username);
          window.location.href = "../pages/admin.html";
        } catch (err) {
          errorBox.textContent =
            err.message === "Failed to fetch"
              ? "Server backend belum berjalan. Jalankan `npm start` terlebih dahulu."
              : err.message;
          errorBox.classList.add("show");
          passInput.value = "";
          passInput.focus();
        }
      });
    }
    return;
  }

  /* ---------- DASHBOARD PAGE ---------- */
  if (page !== "dashboard") return;

  const token = sessionStorage.getItem(TOKEN_KEY);
  if (!token) {
    window.location.replace("../loginadmin/");
    return;
  }

  const userEl = document.getElementById("adminUser");
  if (userEl) {
    userEl.textContent = sessionStorage.getItem(USER_KEY) || "chelAdmin@gmail.com";
  }

  const alertBox = document.getElementById("dashAlert");
  function showAlert(msg, isError = false) {
    if (!alertBox) return;
    alertBox.textContent = msg;
    alertBox.className = "admin-alert show " + (isError ? "err" : "ok");
    if (!isError) {
      setTimeout(() => alertBox.classList.remove("show"), 3200);
    }
  }

  async function apiFetch(url, options = {}) {
    const res = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
        ...(options.headers || {}),
      },
    });
    if (res.status === 401) {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
      window.location.replace("../loginadmin/");
      throw new Error("Sesi berakhir, silakan login ulang.");
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Terjadi kesalahan.");
    return data;
  }

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { Authorization: "Bearer " + token },
        });
      } catch (_) {}
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
      window.location.href = "../loginadmin/";
    });
  }

  /* ---------- Admin Nav Switching ---------- */
  const navEl = document.querySelector("nav");
  const burgerEl = document.getElementById("bg");
  function switchView(name) {
    const valid = ["dashboard", "exp", "prj", "cert", "tech", "tool"];
    const target = valid.includes(name) ? name : "dashboard";

    document.querySelectorAll("nav ul a[data-nav]").forEach((a) => {
      a.classList.toggle("on", a.dataset.nav === target);
    });
    document.querySelectorAll(".admin-view").forEach((v) => {
      v.classList.toggle("active", v.id === "view-" + target);
    });

    if (navEl && navEl.classList.contains("open")) {
      navEl.classList.remove("open");
      if (burgerEl) burgerEl.setAttribute("aria-expanded", "false");
    }
  }

  document.querySelectorAll("[data-nav]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      const target = el.dataset.nav;
      history.replaceState(null, "", "#" + target);
      switchView(target);
    });
  });

  switchView((location.hash || "").replace("#", "") || "dashboard");

  /* ---------- Modal Helpers ---------- */
  function openModal(id) {
    const m = document.getElementById(id);
    if (m && typeof m.showModal === "function") m.showModal();
  }
  function closeModal(id) {
    const m = document.getElementById(id);
    if (m && typeof m.close === "function") m.close();
  }

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.close));
  });

  document.querySelectorAll("dialog.admin-modal").forEach((dlg) => {
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) dlg.close();
    });
  });

  /* ---------- State & Rendering ---------- */
  let state = {
    experiences: [],
    projects: [],
    certificates: [],
    technologies: [],
    toolsSoftSkills: [],
  };

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function loadAll() {
    try {
      state = await apiFetch("/api/portfolio");
      populateCertYears();
      renderStats();
      renderExpTable();
      renderPrjTable();
      renderCertTable();
      renderTechTable();
      renderToolTable();
    } catch (err) {
      showAlert(err.message, true);
    }
  }

  function renderStats() {
    document.getElementById("statExp").textContent = state.experiences.length;
    document.getElementById("statPrj").textContent = state.projects.length;
    document.getElementById("statCert").textContent = state.certificates.length;
    document.getElementById("statTech").textContent = state.technologies.length;
    document.getElementById("statTool").textContent = state.toolsSoftSkills.length;
  }

  function populateCertYears() {
    const sel = document.getElementById("certFilter");
    if (!sel) return;
    const prev = sel.value || "all";
    const years = [
      ...new Set(
        state.certificates
          .map((c) => (c.issued_year || "").trim())
          .filter(Boolean)
      ),
    ].sort((a, b) => b.localeCompare(a));
    sel.innerHTML =
      `<option value="all">Semua Tahun</option>` +
      years.map((y) => `<option value="${esc(y)}">${esc(y)}</option>`).join("");
    if ([...sel.options].some((o) => o.value === prev)) sel.value = prev;
  }

  const CAT_STYLE = {
    work: { n: "Work", c: "--c-work" },
    internship: { n: "Internship", c: "--c-intern" },
    organisasi: { n: "Organisasi", c: "--c-org" },
    panitia: { n: "Panitia", c: "--c-panitia" },
    volunteer: { n: "Volunteer", c: "--c-vol" },
    it: { n: "IT", c: "--c-it" },
    video_editing: { n: "Video Editing", c: "--c-video" },
  };

  const MONTHS = {
    jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5,
    jun: 6, jul: 7, agu: 8, aug: 8, sep: 9, okt: 10,
    oct: 10, nov: 11, des: 12, dec: 12,
  };

  function periodScore(period) {
    if (!period || !String(period).trim()) return 0;
    const s = String(period).toLowerCase();
    const parts = s.split(/[-–]/);
    const target = parts[parts.length - 1];
    const yrMatches = target.match(/\d{4}/g) || s.match(/\d{4}/g);
    if (!yrMatches) return 0;
    const year = parseInt(yrMatches[yrMatches.length - 1], 10);
    let month = 6;
    for (const [k, v] of Object.entries(MONTHS)) {
      if (target.includes(k)) {
        month = v;
        break;
      }
    }
    return year * 100 + month;
  }

  function renderExpTable() {
    const q = (document.getElementById("expSearch").value || "").toLowerCase().trim();
    const cat = document.getElementById("expFilter").value;
    const sort = document.getElementById("expSort").value;
    let rows = state.experiences.filter((e) => {
      if (cat !== "all" && e.category !== cat) return false;
      if (!q) return true;
      return (
        (e.title || "").toLowerCase().includes(q) ||
        (e.description || "").toLowerCase().includes(q) ||
        (e.period || "").toLowerCase().includes(q)
      );
    });
    if (sort === "newest") {
      rows = [...rows].sort((a, b) => periodScore(b.period) - periodScore(a.period));
    } else if (sort === "oldest") {
      rows = [...rows].sort((a, b) => {
        const sa = periodScore(a.period) || 999999;
        const sb = periodScore(b.period) || 999999;
        return sa - sb;
      });
    }
    const tbody = document.getElementById("expTbody");
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="table-empty">Tidak ada data experience yang cocok.</td></tr>`;
      return;
    }
    tbody.innerHTML = rows
      .map((e) => {
        const st = CAT_STYLE[e.category] || { n: e.category, c: "--accent" };
        const imgCount = (e.images || []).length;
        return `
        <tr>
          <td><span class="admin-badge cat" style="--c:var(${st.c})">${esc(st.n)}</span></td>
          <td class="td-title">${esc(e.title)}</td>
          <td>${esc(e.period || "-")}</td>
          <td>${imgCount ? `<span class="admin-badge home">${imgCount} Foto</span>` : "-"}</td>
          <td>${e.is_featured ? '<span class="admin-badge home">Ya</span>' : "-"}</td>
          <td>
            <div class="td-actions">
              <button type="button" class="btn-sm" data-edit-exp="${e.id}">Edit</button>
              <button type="button" class="btn-sm del" data-del-exp="${e.id}">Hapus</button>
            </div>
          </td>
        </tr>`;
      })
      .join("");
  }

  function renderPrjTable() {
    const q = (document.getElementById("prjSearch").value || "").toLowerCase().trim();
    const cat = document.getElementById("prjFilter").value;
    const rows = state.projects.filter((p) => {
      if (cat !== "all" && p.category !== cat) return false;
      if (!q) return true;
      return (
        (p.title || "").toLowerCase().includes(q) ||
        (p.role || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q) ||
        (p.stacks || []).join(" ").toLowerCase().includes(q)
      );
    });
    const tbody = document.getElementById("prjTbody");
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="8" class="table-empty">Tidak ada data project yang cocok.</td></tr>`;
      return;
    }
    tbody.innerHTML = rows
      .map((p) => {
        const st = CAT_STYLE[p.category] || { n: p.category, c: "--accent" };
        return `
        <tr>
          <td><span class="admin-badge cat" style="--c:var(${st.c})">${esc(st.n)}</span></td>
          <td class="td-title">${esc(p.title)}</td>
          <td>${esc(p.role)}</td>
          <td>${esc((p.stacks || []).join(", ") || "-")}</td>
          <td>${p.image_url ? `<a href="${esc(p.image_url)}" target="_blank" rel="noopener" class="admin-badge home">Lihat</a>` : "-"}</td>
          <td>${p.project_url ? `<a href="${esc(p.project_url)}" target="_blank" rel="noopener" class="admin-badge home">Buka</a>` : "-"}</td>
          <td>${p.is_featured ? '<span class="admin-badge home">Ya</span>' : "-"}</td>
          <td>
            <div class="td-actions">
              <button type="button" class="btn-sm" data-edit-prj="${p.id}">Edit</button>
              <button type="button" class="btn-sm del" data-del-prj="${p.id}">Hapus</button>
            </div>
          </td>
        </tr>`;
      })
      .join("");
  }

  function renderCertTable() {
    const q = (document.getElementById("certSearch").value || "").toLowerCase().trim();
    const yr = document.getElementById("certFilter").value;
    const rows = state.certificates.filter((c) => {
      if (yr !== "all" && (c.issued_year || "").trim() !== yr) return false;
      if (!q) return true;
      return (
        (c.title || "").toLowerCase().includes(q) ||
        (c.issuer || "").toLowerCase().includes(q)
      );
    });
    const tbody = document.getElementById("certTbody");
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="table-empty">Tidak ada data certificate yang cocok.</td></tr>`;
      return;
    }
    tbody.innerHTML = rows
      .map(
        (c) => `
        <tr>
          <td class="td-title">${esc(c.title)}</td>
          <td>${esc(c.issuer || "-")}</td>
          <td>${esc(c.issued_year || "-")}</td>
          <td>${
            c.image_url
              ? `<a href="${esc(c.image_url)}" target="_blank" rel="noopener" class="admin-badge home">Lihat Gambar</a>`
              : "-"
          }</td>
          <td>
            <div class="td-actions">
              <button type="button" class="btn-sm" data-edit-cert="${c.id}">Edit</button>
              <button type="button" class="btn-sm del" data-del-cert="${c.id}">Hapus</button>
            </div>
          </td>
        </tr>`
      )
      .join("");
  }

  function renderTechTable() {
    const q = (document.getElementById("techSearch").value || "").toLowerCase().trim();
    const sort = document.getElementById("techFilter").value;
    let rows = state.technologies.filter((t) =>
      !q ? true : (t.name || "").toLowerCase().includes(q)
    );
    if (sort === "az") rows = [...rows].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "za") rows = [...rows].sort((a, b) => b.name.localeCompare(a.name));

    const tbody = document.getElementById("techTbody");
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="3" class="table-empty">Tidak ada data technology yang cocok.</td></tr>`;
      return;
    }
    tbody.innerHTML = rows
      .map(
        (t, idx) => `
        <tr>
          <td>${idx + 1}</td>
          <td class="td-title">${esc(t.name)}</td>
          <td>
            <div class="td-actions">
              <button type="button" class="btn-sm del" data-del-tech="${t.id}">Hapus</button>
            </div>
          </td>
        </tr>`
      )
      .join("");
  }

  function renderToolTable() {
    const q = (document.getElementById("toolSearch").value || "").toLowerCase().trim();
    const tp = document.getElementById("toolFilter").value;
    const rows = state.toolsSoftSkills.filter((t) => {
      if (tp !== "all" && t.type !== tp) return false;
      if (!q) return true;
      return (t.name || "").toLowerCase().includes(q);
    });
    const tbody = document.getElementById("toolTbody");
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="3" class="table-empty">Tidak ada data tool / soft skill yang cocok.</td></tr>`;
      return;
    }
    tbody.innerHTML = rows
      .map(
        (t) => `
        <tr>
          <td class="td-title">${esc(t.name)}</td>
          <td><span class="admin-badge">${t.type === "soft_skill" ? "Soft Skill" : "Tool"}</span></td>
          <td>
            <div class="td-actions">
              <button type="button" class="btn-sm del" data-del-tool="${t.id}">Hapus</button>
            </div>
          </td>
        </tr>`
      )
      .join("");
  }

  /* ---------- Search & Filter Listeners ---------- */
  document.getElementById("expSearch").addEventListener("input", renderExpTable);
  document.getElementById("expFilter").addEventListener("change", renderExpTable);
  document.getElementById("expSort").addEventListener("change", renderExpTable);
  document.getElementById("prjSearch").addEventListener("input", renderPrjTable);
  document.getElementById("prjFilter").addEventListener("change", renderPrjTable);
  document.getElementById("certSearch").addEventListener("input", renderCertTable);
  document.getElementById("certFilter").addEventListener("change", renderCertTable);
  document.getElementById("techSearch").addEventListener("input", renderTechTable);
  document.getElementById("techFilter").addEventListener("change", renderTechTable);
  document.getElementById("toolSearch").addEventListener("input", renderToolTable);
  document.getElementById("toolFilter").addEventListener("change", renderToolTable);

  /* ---------- Experience Multi-Image Slider ---------- */
  let expImages = [];
  let expSlideIdx = 0;

  function toRawImg(url) {
    const s = String(url || "").trim();
    const gh = s.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/i);
    return gh ? `https://raw.githubusercontent.com/${gh[1]}/${gh[2]}/${gh[3]}` : s;
  }

  function renderExpSlider() {
    const box = document.getElementById("expSlider");
    const imgEl = document.getElementById("expSlideImg");
    const countEl = document.getElementById("expSlideCount");
    const prevBtn = document.getElementById("expPrev");
    const nextBtn = document.getElementById("expNext");

    if (!expImages.length) {
      box.hidden = true;
      imgEl.src = "";
      return;
    }
    if (expSlideIdx >= expImages.length) expSlideIdx = expImages.length - 1;
    if (expSlideIdx < 0) expSlideIdx = 0;

    box.hidden = false;
    imgEl.src = toRawImg(expImages[expSlideIdx]);
    countEl.textContent = `${expSlideIdx + 1} / ${expImages.length}`;
    const multi = expImages.length > 1;
    prevBtn.hidden = !multi;
    nextBtn.hidden = !multi;
  }

  document.getElementById("expImgAddBtn").addEventListener("click", () => {
    const input = document.getElementById("expImgInput");
    const url = toRawImg(input.value);
    if (!url) return;
    expImages.push(url);
    expSlideIdx = expImages.length - 1;
    input.value = "";
    renderExpSlider();
  });

  document.getElementById("expPrev").addEventListener("click", () => {
    if (!expImages.length) return;
    expSlideIdx = (expSlideIdx - 1 + expImages.length) % expImages.length;
    renderExpSlider();
  });

  document.getElementById("expNext").addEventListener("click", () => {
    if (!expImages.length) return;
    expSlideIdx = (expSlideIdx + 1) % expImages.length;
    renderExpSlider();
  });

  document.getElementById("expSlideDel").addEventListener("click", () => {
    if (!expImages.length) return;
    expImages.splice(expSlideIdx, 1);
    if (expSlideIdx >= expImages.length) expSlideIdx = Math.max(0, expImages.length - 1);
    renderExpSlider();
  });

  /* ---------- Add Button Listeners (Open Modal) ---------- */
  const expForm = document.getElementById("expForm");
  document.getElementById("expAddBtn").addEventListener("click", () => {
    expForm.reset();
    document.getElementById("expId").value = "";
    document.getElementById("expFormTitle").textContent = "Tambah Experience";
    expImages = [];
    expSlideIdx = 0;
    renderExpSlider();
    openModal("expModal");
  });

  const prjForm = document.getElementById("prjForm");
  document.getElementById("prjAddBtn").addEventListener("click", () => {
    prjForm.reset();
    document.getElementById("prjId").value = "";
    document.getElementById("prjFormTitle").textContent = "Tambah Project";
    openModal("prjModal");
  });

  const certForm = document.getElementById("certForm");
  document.getElementById("certAddBtn").addEventListener("click", () => {
    certForm.reset();
    document.getElementById("certId").value = "";
    document.getElementById("certFormTitle").textContent = "Tambah Certificate";
    openModal("certModal");
  });

  const techForm = document.getElementById("techForm");
  document.getElementById("techAddBtn").addEventListener("click", () => {
    techForm.reset();
    openModal("techModal");
  });

  const toolForm = document.getElementById("toolForm");
  document.getElementById("toolAddBtn").addEventListener("click", () => {
    toolForm.reset();
    openModal("toolModal");
  });

  /* ---------- Form Submit Handlers ---------- */
  expForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("expId").value;
    const pendingImg = toRawImg(document.getElementById("expImgInput").value);
    if (pendingImg) {
      expImages.push(pendingImg);
      document.getElementById("expImgInput").value = "";
    }
    const payload = {
      category: document.getElementById("expCat").value,
      title: document.getElementById("expTitle").value,
      period: document.getElementById("expPeriod").value,
      description: document.getElementById("expDesc").value,
      is_featured: document.getElementById("expFeat").checked,
      images: expImages,
    };
    try {
      await apiFetch(id ? `/api/experiences/${id}` : "/api/experiences", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      closeModal("expModal");
      showAlert(id ? "Experience diperbarui." : "Experience ditambahkan.");
      await loadAll();
    } catch (err) {
      showAlert(err.message, true);
    }
  });

  prjForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("prjId").value;
    const stacksRaw = document.getElementById("prjStacks").value;
    const payload = {
      category: document.getElementById("prjCat").value,
      title: document.getElementById("prjTitle").value,
      role: document.getElementById("prjRole").value,
      stacks: stacksRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      image_url: document.getElementById("prjImage").value,
      project_url: document.getElementById("prjUrl").value,
      description: document.getElementById("prjDesc").value,
      is_featured: document.getElementById("prjFeat").checked,
    };
    try {
      await apiFetch(id ? `/api/projects/${id}` : "/api/projects", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      closeModal("prjModal");
      showAlert(id ? "Project diperbarui." : "Project ditambahkan.");
      await loadAll();
    } catch (err) {
      showAlert(err.message, true);
    }
  });

  certForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("certId").value;
    const payload = {
      title: document.getElementById("certTitle").value,
      issuer: document.getElementById("certIssuer").value,
      issued_year: document.getElementById("certYear").value,
      image_url: document.getElementById("certImage").value,
    };
    try {
      await apiFetch(id ? `/api/certificates/${id}` : "/api/certificates", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      closeModal("certModal");
      showAlert(id ? "Certificate diperbarui." : "Certificate ditambahkan.");
      await loadAll();
    } catch (err) {
      showAlert(err.message, true);
    }
  });

  techForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("techName");
    try {
      await apiFetch("/api/technologies", {
        method: "POST",
        body: JSON.stringify({ name: input.value }),
      });
      closeModal("techModal");
      showAlert("Technology ditambahkan.");
      await loadAll();
    } catch (err) {
      showAlert(err.message, true);
    }
  });

  toolForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const type = document.getElementById("toolType").value;
    const input = document.getElementById("toolName");
    try {
      await apiFetch("/api/tools-soft-skills", {
        method: "POST",
        body: JSON.stringify({ name: input.value, type }),
      });
      closeModal("toolModal");
      showAlert("Item ditambahkan.");
      await loadAll();
    } catch (err) {
      showAlert(err.message, true);
    }
  });

  /* ---------- Table Edit & Delete Delegated Handlers ---------- */
  document.addEventListener("click", async (e) => {
    const t = e.target;

    if (t.dataset.editExp) {
      const item = state.experiences.find((x) => x.id === +t.dataset.editExp);
      if (!item) return;
      document.getElementById("expId").value = item.id;
      document.getElementById("expCat").value = item.category;
      document.getElementById("expTitle").value = item.title;
      document.getElementById("expPeriod").value = item.period || "";
      document.getElementById("expDesc").value = item.description;
      document.getElementById("expFeat").checked = !!item.is_featured;
      document.getElementById("expImgInput").value = "";
      expImages = [...(item.images || [])];
      expSlideIdx = 0;
      renderExpSlider();
      document.getElementById("expFormTitle").textContent = "Edit Experience";
      openModal("expModal");
      return;
    }

    if (t.dataset.delExp && confirm("Hapus experience ini?")) {
      try {
        await apiFetch(`/api/experiences/${t.dataset.delExp}`, { method: "DELETE" });
        showAlert("Experience dihapus.");
        await loadAll();
      } catch (err) {
        showAlert(err.message, true);
      }
      return;
    }

    if (t.dataset.editPrj) {
      const item = state.projects.find((x) => x.id === +t.dataset.editPrj);
      if (!item) return;
      document.getElementById("prjId").value = item.id;
      document.getElementById("prjCat").value = item.category;
      document.getElementById("prjTitle").value = item.title;
      document.getElementById("prjRole").value = item.role;
      document.getElementById("prjStacks").value = (item.stacks || []).join(", ");
      document.getElementById("prjImage").value = item.image_url || "";
      document.getElementById("prjUrl").value = item.project_url || "";
      document.getElementById("prjDesc").value = item.description;
      document.getElementById("prjFeat").checked = !!item.is_featured;
      document.getElementById("prjFormTitle").textContent = "Edit Project";
      openModal("prjModal");
      return;
    }

    if (t.dataset.delPrj && confirm("Hapus project ini?")) {
      try {
        await apiFetch(`/api/projects/${t.dataset.delPrj}`, { method: "DELETE" });
        showAlert("Project dihapus.");
        await loadAll();
      } catch (err) {
        showAlert(err.message, true);
      }
      return;
    }

    if (t.dataset.editCert) {
      const item = state.certificates.find((x) => x.id === +t.dataset.editCert);
      if (!item) return;
      document.getElementById("certId").value = item.id;
      document.getElementById("certTitle").value = item.title;
      document.getElementById("certIssuer").value = item.issuer || "";
      document.getElementById("certYear").value = item.issued_year || "";
      document.getElementById("certImage").value = item.image_url || "";
      document.getElementById("certFormTitle").textContent = "Edit Certificate";
      openModal("certModal");
      return;
    }

    if (t.dataset.delCert && confirm("Hapus certificate ini?")) {
      try {
        await apiFetch(`/api/certificates/${t.dataset.delCert}`, { method: "DELETE" });
        showAlert("Certificate dihapus.");
        await loadAll();
      } catch (err) {
        showAlert(err.message, true);
      }
      return;
    }

    if (t.dataset.delTech && confirm("Hapus technology ini?")) {
      try {
        await apiFetch(`/api/technologies/${t.dataset.delTech}`, { method: "DELETE" });
        showAlert("Technology dihapus.");
        await loadAll();
      } catch (err) {
        showAlert(err.message, true);
      }
      return;
    }

    if (t.dataset.delTool && confirm("Hapus item ini?")) {
      try {
        await apiFetch(`/api/tools-soft-skills/${t.dataset.delTool}`, { method: "DELETE" });
        showAlert("Item dihapus.");
        await loadAll();
      } catch (err) {
        showAlert(err.message, true);
      }
    }
  });

  loadAll();
})();
