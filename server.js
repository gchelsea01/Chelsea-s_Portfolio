require("dotenv").config();
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const mysql = require("mysql2/promise");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const ADMIN_USER = process.env.ADMIN_USER || "chelAdmin@gmail.com";
const ADMIN_PASS = process.env.ADMIN_PASS || "Chelsea3002";
const AUTH_SECRET = process.env.AUTH_SECRET || `${ADMIN_USER}:${ADMIN_PASS}:chelsea-secret`;

const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  database: process.env.DB_NAME || "chelsea_portfolio",
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : undefined,
  waitForConnections: true,
  connectionLimit: 10,
});

// Pastikan tabel experience_images tersedia
pool
  .query(
    `CREATE TABLE IF NOT EXISTS experience_images (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      experience_id INT UNSIGNED NOT NULL,
      image_url VARCHAR(500) NOT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      PRIMARY KEY (id),
      INDEX idx_exp_images_exp (experience_id),
      CONSTRAINT fk_exp_images_exp
        FOREIGN KEY (experience_id) REFERENCES experiences (id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  )
  .catch((err) => {
    console.warn("Init experience_images warning:", err.message);
  });

// Token HMAC stateless agar tetap valid di Vercel Serverless
function signToken(username) {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 hari
  const payload = Buffer.from(JSON.stringify({ u: username, exp })).toString("base64url");
  const sig = crypto.createHmac("sha256", AUTH_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", AUTH_SECRET).update(payload).digest("base64url");
  if (sig !== expected) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.exp || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

app.use(express.json());
app.use(express.static(path.join(__dirname)));

function requireAuth(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!verifyToken(token)) {
    return res.status(401).json({ error: "Unauthorized. Silakan login ulang." });
  }
  next();
}

/* ---------- Auth ---------- */
app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body || {};
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    const token = signToken(username);
    return res.json({ token, username });
  }
  return res.status(401).json({ error: "Username atau password salah." });
});

app.post("/api/auth/logout", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({ username: ADMIN_USER });
});

/* ---------- Public Portfolio Data ---------- */
app.get("/api/portfolio", async (_req, res) => {
  try {
    const [experiences] = await pool.query(
      "SELECT id, category, title, description, period, image_url, is_featured, sort_order FROM experiences ORDER BY sort_order ASC, id DESC"
    );
    const [expImages] = await pool.query(
      "SELECT experience_id, image_url FROM experience_images ORDER BY sort_order ASC, id ASC"
    );
    const [projects] = await pool.query(
      "SELECT id, category, title, role, description, project_url, image_url, is_featured, sort_order FROM projects ORDER BY sort_order ASC, id DESC"
    );
    const [stacks] = await pool.query(
      "SELECT project_id, stack_name FROM project_stacks ORDER BY id ASC"
    );
    const [certificates] = await pool.query(
      "SELECT id, title, issuer, issued_year, credential_url, image_url, sort_order FROM certificates ORDER BY sort_order ASC, id DESC"
    );
    const [technologies] = await pool.query(
      "SELECT id, name, sort_order FROM technologies ORDER BY sort_order ASC, id ASC"
    );
    const [toolsSoftSkills] = await pool.query(
      "SELECT id, name, type, sort_order FROM tools_soft_skills ORDER BY sort_order ASC, id ASC"
    );

    const expImgMap = {};
    for (const img of expImages) {
      if (!expImgMap[img.experience_id]) expImgMap[img.experience_id] = [];
      expImgMap[img.experience_id].push(img.image_url);
    }
    const experiencesWithImages = experiences.map((e) => ({
      ...e,
      images: expImgMap[e.id] || (e.image_url ? [e.image_url] : []),
    }));

    const stackMap = {};
    for (const s of stacks) {
      if (!stackMap[s.project_id]) stackMap[s.project_id] = [];
      stackMap[s.project_id].push(s.stack_name);
    }
    const projectsWithStacks = projects.map((p) => ({
      ...p,
      stacks: stackMap[p.id] || [],
    }));

    res.json({
      experiences: experiencesWithImages,
      projects: projectsWithStacks,
      certificates,
      technologies,
      toolsSoftSkills,
    });
  } catch (err) {
    console.error("GET /api/portfolio error:", err.message);
    res.status(500).json({ error: "Gagal mengambil data dari MySQL: " + err.message });
  }
});

/* ---------- Experiences CRUD ---------- */
app.post("/api/experiences", requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { category, title, description, period, is_featured, images } = req.body || {};
    if (!category || !title || !description) {
      conn.release();
      return res.status(400).json({ error: "Category, title, dan description wajib diisi." });
    }
    await conn.beginTransaction();
    const [result] = await conn.query(
      "INSERT INTO experiences (category, title, description, period, is_featured) VALUES (?, ?, ?, ?, ?)",
      [category, title.trim(), description.trim(), period ? period.trim() : null, is_featured ? 1 : 0]
    );
    const expId = result.insertId;
    if (Array.isArray(images) && images.length) {
      const values = images
        .map((u, idx) => [expId, normalizeImageUrl(u), idx])
        .filter((v) => v[1]);
      if (values.length) {
        await conn.query("INSERT INTO experience_images (experience_id, image_url, sort_order) VALUES ?", [values]);
      }
    }
    await conn.commit();
    res.status(201).json({ id: expId });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

app.put("/api/experiences/:id", requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { category, title, description, period, is_featured, images } = req.body || {};
    if (!category || !title || !description) {
      conn.release();
      return res.status(400).json({ error: "Category, title, dan description wajib diisi." });
    }
    await conn.beginTransaction();
    await conn.query(
      "UPDATE experiences SET category = ?, title = ?, description = ?, period = ?, is_featured = ? WHERE id = ?",
      [category, title.trim(), description.trim(), period ? period.trim() : null, is_featured ? 1 : 0, req.params.id]
    );
    await conn.query("DELETE FROM experience_images WHERE experience_id = ?", [req.params.id]);
    if (Array.isArray(images) && images.length) {
      const values = images
        .map((u, idx) => [req.params.id, normalizeImageUrl(u), idx])
        .filter((v) => v[1]);
      if (values.length) {
        await conn.query("INSERT INTO experience_images (experience_id, image_url, sort_order) VALUES ?", [values]);
      }
    }
    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

app.delete("/api/experiences/:id", requireAuth, async (req, res) => {
  try {
    await pool.query("DELETE FROM experiences WHERE id = ?", [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- Projects CRUD ---------- */
app.post("/api/projects", requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { category, title, role, description, project_url, image_url, is_featured, stacks } = req.body || {};
    if (!category || !title || !role || !description) {
      conn.release();
      return res.status(400).json({ error: "Category, title, role, dan description wajib diisi." });
    }
    await conn.beginTransaction();
    const [result] = await conn.query(
      "INSERT INTO projects (category, title, role, description, project_url, image_url, is_featured) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [
        category,
        title.trim(),
        role.trim(),
        description.trim(),
        project_url ? project_url.trim() : null,
        normalizeImageUrl(image_url),
        is_featured ? 1 : 0,
      ]
    );
    const projectId = result.insertId;
    if (Array.isArray(stacks) && stacks.length) {
      const values = stacks.map((s) => [projectId, String(s).trim()]).filter((v) => v[1]);
      if (values.length) {
        await conn.query("INSERT INTO project_stacks (project_id, stack_name) VALUES ?", [values]);
      }
    }
    await conn.commit();
    res.status(201).json({ id: projectId });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

app.put("/api/projects/:id", requireAuth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { category, title, role, description, project_url, image_url, is_featured, stacks } = req.body || {};
    if (!category || !title || !role || !description) {
      conn.release();
      return res.status(400).json({ error: "Category, title, role, dan description wajib diisi." });
    }
    await conn.beginTransaction();
    await conn.query(
      "UPDATE projects SET category = ?, title = ?, role = ?, description = ?, project_url = ?, image_url = ?, is_featured = ? WHERE id = ?",
      [
        category,
        title.trim(),
        role.trim(),
        description.trim(),
        project_url ? project_url.trim() : null,
        normalizeImageUrl(image_url),
        is_featured ? 1 : 0,
        req.params.id,
      ]
    );
    await conn.query("DELETE FROM project_stacks WHERE project_id = ?", [req.params.id]);
    if (Array.isArray(stacks) && stacks.length) {
      const values = stacks.map((s) => [req.params.id, String(s).trim()]).filter((v) => v[1]);
      if (values.length) {
        await conn.query("INSERT INTO project_stacks (project_id, stack_name) VALUES ?", [values]);
      }
    }
    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

app.delete("/api/projects/:id", requireAuth, async (req, res) => {
  try {
    await pool.query("DELETE FROM projects WHERE id = ?", [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function normalizeImageUrl(url) {
  if (!url) return null;
  const s = String(url).trim();
  if (!s) return null;
  const ghBlob = s.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/i);
  if (ghBlob) {
    return `https://raw.githubusercontent.com/${ghBlob[1]}/${ghBlob[2]}/${ghBlob[3]}`;
  }
  return s;
}

/* ---------- Certificates CRUD ---------- */
app.post("/api/certificates", requireAuth, async (req, res) => {
  try {
    const { title, issuer, issued_year, credential_url, image_url } = req.body || {};
    if (!title) {
      return res.status(400).json({ error: "Judul sertifikat wajib diisi." });
    }
    const [result] = await pool.query(
      "INSERT INTO certificates (title, issuer, issued_year, credential_url, image_url) VALUES (?, ?, ?, ?, ?)",
      [
        title.trim(),
        issuer ? issuer.trim() : null,
        issued_year ? issued_year.trim() : null,
        credential_url ? credential_url.trim() : null,
        normalizeImageUrl(image_url),
      ]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/certificates/:id", requireAuth, async (req, res) => {
  try {
    const { title, issuer, issued_year, credential_url, image_url } = req.body || {};
    if (!title) {
      return res.status(400).json({ error: "Judul sertifikat wajib diisi." });
    }
    await pool.query(
      "UPDATE certificates SET title = ?, issuer = ?, issued_year = ?, credential_url = ?, image_url = ? WHERE id = ?",
      [
        title.trim(),
        issuer ? issuer.trim() : null,
        issued_year ? issued_year.trim() : null,
        credential_url ? credential_url.trim() : null,
        normalizeImageUrl(image_url),
        req.params.id,
      ]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/certificates/:id", requireAuth, async (req, res) => {
  try {
    await pool.query("DELETE FROM certificates WHERE id = ?", [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- Technologies CRUD ---------- */
app.post("/api/technologies", requireAuth, async (req, res) => {
  try {
    const { name } = req.body || {};
    if (!name || !name.trim()) {
      return res.status(400).json({ error: "Nama teknologi wajib diisi." });
    }
    const [result] = await pool.query("INSERT INTO technologies (name) VALUES (?)", [name.trim()]);
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/technologies/:id", requireAuth, async (req, res) => {
  try {
    await pool.query("DELETE FROM technologies WHERE id = ?", [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ---------- Tools & Soft Skills CRUD ---------- */
app.post("/api/tools-soft-skills", requireAuth, async (req, res) => {
  try {
    const { name, type } = req.body || {};
    if (!name || !name.trim()) {
      return res.status(400).json({ error: "Nama item wajib diisi." });
    }
    const validType = type === "soft_skill" ? "soft_skill" : "tool";
    const [result] = await pool.query(
      "INSERT INTO tools_soft_skills (name, type) VALUES (?, ?)",
      [name.trim(), validType]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/tools-soft-skills/:id", requireAuth, async (req, res) => {
  try {
    await pool.query("DELETE FROM tools_soft_skills WHERE id = ?", [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
    console.log(`Admin login: http://localhost:${PORT}/loginadmin/`);
  });
}

module.exports = app;
