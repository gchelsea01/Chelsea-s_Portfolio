/* ==========================================================
   admin.js — autentikasi sederhana & render dashboard admin
   ========================================================== */
(function () {
  const AUTH_KEY = "chelsea_admin_auth";
  const USER_KEY = "chelsea_admin_user";
  const VALID_USER = "chelAdmin@gmail.com";
  const VALID_PASS = "Chelsea3002";

  const page = document.body.dataset.adminPage;

  if (page === "login") {
    if (sessionStorage.getItem(AUTH_KEY) === "true") {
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
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const username = userInput.value.trim();
        const password = passInput.value;

        if (username === VALID_USER && password === VALID_PASS) {
          sessionStorage.setItem(AUTH_KEY, "true");
          sessionStorage.setItem(USER_KEY, username);
          window.location.href = "../pages/admin.html";
        } else {
          errorBox.textContent = "Username atau password salah.";
          errorBox.classList.add("show");
          passInput.value = "";
          passInput.focus();
        }
      });
    }
  }

  if (page === "dashboard") {
    if (sessionStorage.getItem(AUTH_KEY) !== "true") {
      window.location.replace("../loginadmin/");
      return;
    }

    const userEl = document.getElementById("adminUser");
    if (userEl) {
      userEl.textContent = sessionStorage.getItem(USER_KEY) || VALID_USER;
    }

    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        sessionStorage.removeItem(AUTH_KEY);
        sessionStorage.removeItem(USER_KEY);
        window.location.href = "../loginadmin/";
      });
    }

    // Render statistik sederhana dari data portfolio (EXP, PRJ, CERT di script.js)
    const expCount = typeof EXP !== "undefined" ? EXP.length : 0;
    const prjCount = typeof PRJ !== "undefined" ? PRJ.length : 0;
    const certCount = typeof CERT !== "undefined" ? CERT.length : 0;

    const statExp = document.getElementById("statExp");
    const statPrj = document.getElementById("statPrj");
    const statCert = document.getElementById("statCert");
    if (statExp) statExp.textContent = expCount;
    if (statPrj) statPrj.textContent = prjCount;
    if (statCert) statCert.textContent = certCount;

    const recentExp = document.getElementById("recentExp");
    if (recentExp && typeof EXP !== "undefined") {
      recentExp.innerHTML = EXP.slice(0, 5)
        .map(
          ([, title, , year]) =>
            `<li><span class="title">${title}</span><span class="meta">${year}</span></li>`
        )
        .join("");
    }

    const recentPrj = document.getElementById("recentPrj");
    if (recentPrj && typeof PRJ !== "undefined") {
      recentPrj.innerHTML = PRJ.slice(0, 5)
        .map(
          ([, title, role]) =>
            `<li><span class="title">${title}</span><span class="meta">${role}</span></li>`
        )
        .join("");
    }
  }
})();
