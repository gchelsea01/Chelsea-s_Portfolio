-- ==========================================================
-- Database: chelsea_portfolio (MySQL 8.0+ / MariaDB)
-- Schema + Data awal untuk Portfolio Graciella Chelsea Lu
-- ==========================================================

CREATE DATABASE IF NOT EXISTS `chelsea_portfolio`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `chelsea_portfolio`;

-- ----------------------------------------------------------
-- 1. Tabel experiences (work, internship, organisasi, panitia, volunteer)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `experiences` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category` ENUM('work', 'internship', 'organisasi', 'panitia', 'volunteer') NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `description` TEXT NOT NULL,
  `period` VARCHAR(50) NULL,
  `image_url` VARCHAR(255) NULL,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_experiences_category` (`category`),
  INDEX `idx_experiences_featured` (`is_featured`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `experience_images` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `experience_id` INT UNSIGNED NOT NULL,
  `image_url` VARCHAR(500) NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  INDEX `idx_exp_images_exp` (`experience_id`),
  CONSTRAINT `fk_exp_images_exp`
    FOREIGN KEY (`experience_id`) REFERENCES `experiences` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 2. Tabel projects (it, video_editing) & project_stacks
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `projects` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category` ENUM('it', 'video_editing') NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `role` VARCHAR(120) NOT NULL,
  `description` TEXT NOT NULL,
  `project_url` VARCHAR(255) NULL,
  `image_url` VARCHAR(255) NULL,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_projects_category` (`category`),
  INDEX `idx_projects_featured` (`is_featured`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `project_stacks` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `project_id` INT UNSIGNED NOT NULL,
  `stack_name` VARCHAR(80) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `idx_project_stacks_project` (`project_id`),
  CONSTRAINT `fk_project_stacks_project`
    FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 3. Tabel certificates
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `certificates` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(200) NOT NULL,
  `issuer` VARCHAR(150) NULL,
  `issued_year` VARCHAR(20) NULL,
  `credential_url` VARCHAR(255) NULL,
  `image_url` VARCHAR(255) NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_certificates_order` (`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 4. Tabel technologies
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `technologies` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_technologies_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- 5. Tabel tools_soft_skills
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `tools_soft_skills` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `type` ENUM('tool', 'soft_skill') NOT NULL DEFAULT 'tool',
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tools_soft_skills_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================================
-- SEED DATA (diambil dari portfolio saat ini)
-- ==========================================================

INSERT INTO `experiences` (`category`, `title`, `description`, `period`, `is_featured`, `sort_order`) VALUES
('internship', 'UI/UX Design Intern - Mahreen Indonesia', 'Mendesign website Mahreen Indonesia', '2026', 1, 1),
('internship', 'Data Management Intern — Property Management', 'Mengelola timesheet staf dan catatan inventaris untuk mendukung administrasi payroll dan pelacakan aset yang akurat.', '2026', 0, 2),
('work', 'Teaching Assistant — Venture Creation and Scaling', 'Asisten dosen untuk mata kuliah Introduction to Venture Creation and Scaling.', '2026', 0, 3),
('work', 'Teaching Assistant — Introduction to Entrepreneurship', 'Mendampingi kegiatan belajar mengajar mata kuliah Introduction to Entrepreneurship.', '2025', 1, 4),
('organisasi', 'Secretary — Student Union IMT', 'Menangani administrasi dan korespondensi organisasi mahasiswa Informatika.', '2025/2026', 0, 5),
('panitia', 'Secretary & Treasurer — UC Election Day', 'Mengelola administrasi, jadwal, anggaran, dan koordinasi lintas divisi. PIC Design, Documentation, dan Inventory.', '2026', 1, 6),
('panitia', 'Secretary — NPLC', 'Mengurus proposal, surat resmi, MOU, TOR, sertifikat, dan laporan, serta mengawasi semua divisi sampai hari acara.', '2025', 0, 7),
('panitia', 'Secretary — Informatics Student Camping', 'Mengelola administrasi, penggalangan dana, dan presensi. Juga menjadi PIC juri.', '2025', 0, 8),
('panitia', 'Event Committee — O-Week Batch 1 & 2', 'MC, PIC pembicara, juri showcase, stage manager, dan koordinator registrasi serta tenant.', '2025', 0, 9),
('panitia', 'Mentor — LD101 Batch 3', 'Membimbing peserta, menyampaikan informasi program, dan melakukan evaluasi serta asesmen individual.', '2025', 0, 10),
('panitia', 'Booth Committee - Inauguration Ceremony Prof. Dr. Adi Suryaputra & Prof. Dr. Astrid', 'Served as a booth attendant for the Informatics Department during the inauguration ceremony of Professors Prof. Dr. Adi Suryaputra and Prof. Dr. Astrid. Responsible for managing and presenting the exhibition booth, showcasing a range of projects developed by both students and faculty members.', 'Apr 2026', 0, 11),
('panitia', 'Sponsorship Division - Hackfest 2026', 'Contributed as part of the Sponsorship Division for Hackfest 2026, a UI/UX and hackathon competition organized by the Student Union Informatics. Responsible for identifying and approaching potential sponsors to support the event and ensure successful execution.', 'Sep 2025 - Apr 2026', 0, 12),
('panitia', 'Secretary - Insight PDD Design & Dokum 2026', 'Managed administrative responsibilities for INSIGHT Workshop: PDD Design & Documentation, a program organized by the Student Union Informatics to provide training on design and documentation for Universitas Ciputra students.', 'Jan 2026 - Mei 2026', 0, 13),
('panitia', 'Secretary - Sehat Union 2025/2026', 'Managed administrative responsibilities for Sehat Union 2026, a bonding program for Commitee, Coordinators, and Head of Department within the Student Union Informatics 2026/2027.', 'Feb 2026 - Jun 2026', 0, 14),
('panitia', 'Event Division - Red Carpet Night 2026', 'Contributed as part of the Event Division for Red Carpet Night 2026, an awarding event for SIFT students organized by the Student Union Informatics and Student Union Information System Business.', 'Okt 2025 - Mar 2026', 0, 15),
('panitia', 'Secretary - IDEA Fest 2025', 'Managed administrative responsibilities for IDEA Fest 2025, a business plan competition organized by the Student Union Informatics and Information Systems Business in collaboration with SPILL.', 'Jul 2025 - Sep 2025', 0, 16),
('panitia', 'Secretary - Digital Entrepreneurship Workshop 2025', 'Managed administrative responsibilities for Digital Entrepreneurship Workshop 2025, a program organized by the Student Union Informatics to provide training for the 2025 Informatics cohort on Figma and Lean Canvas.', 'Jul 2025 - Nov 2025', 0, 17),
('panitia', 'Secretary - Pulse Informatics 2025/2026', 'Managed administrative responsibilities for Pulse 2025, an internship program organized by the Student Union Informatics for the 2025 cohort.', 'Sep 2025 - Jun 2026', 0, 18),
('panitia', 'Nomination Division - UC Awarding Night 2025', 'Served as a member of the Nomination Division for UC Awarding Night 2025, an appreciation event recognizing outstanding students and organizations at Ciputra University.', 'Feb 2025 - Mei 2026', 0, 19),
('panitia', 'Event Division - UC Tourism Competition 2025', 'Served as a member of the Event Division for UC Tourism Competition 2025, focusing on managing the Closing Ceremony and Tour Package Competition.', 'Nov 2024 - Apr 2025', 0, 20),
('panitia', 'Event Division - UC Counseling Buddy''s Mindspace 2025', 'Served as a member of the Event Division for Mindspace 2025, managing the seminar segment, stage management, and liaison officer duties.', 'Des 2024 - Mar 2025', 0, 21),
('panitia', 'Inventory Division - National Programming and Logic Competition 12th', 'Served as part of the Inventory Division for the 12th National Programming and Logic Competition (NPLC), managing logistics and vendor coordination.', 'Okt 2024 - Jan 2025', 0, 22),
('volunteer', 'Master of Ceremonies — Community Service Petra 1', 'Menjadi MC pada kegiatan pengabdian masyarakat.', NULL, 0, 23);

INSERT INTO `projects` (`id`, `category`, `title`, `role`, `description`, `is_featured`, `sort_order`) VALUES
(1, 'it', 'Zeneat App', 'UI/UX Design', 'Aplikasi kesehatan mental: jurnal teks dan voice-to-text, AI Wawasan untuk pola emosi, indikator burnout, dan chat dengan konselor.', 1, 1),
(2, 'it', 'StrideApp', 'Application Developer', 'Caregiver Dashboard untuk memantau lansia: ringkasan kesehatan, jadwal obat otomatis, dan integrasi data Apple Watch.', 1, 2),
(3, 'it', 'Aether', 'Application Developer', 'Aplikasi mahasiswa untuk mengelola tugas dengan Task Manager, Focus Timer bermusik tenang, dan Block Game anti-stres.', 1, 3),
(4, 'it', 'EcoPlate', 'UI/UX Design', 'Platform penghubung donatur makanan dan yayasan untuk mengurangi food waste, lengkap dengan donasi, chat, dan peringkat.', 0, 4),
(5, 'it', 'Mahreen Indonesia Hub', 'UI/UX Design', 'Website agency yang dirancang modern dan mudah dipahami agar menarik perhatian generasi masa kini.', 0, 5),
(6, 'it', 'Chelsea’s Web', 'Website Developer', 'Website portfolio responsif berisi profil, pendidikan, keterampilan, aktivitas, pengalaman, dan proyek.', 0, 6),
(7, 'it', 'Sports Store Website', 'Website Developer', 'Toko online olahraga dengan katalog produk dan manajemen data.', 0, 7),
(8, 'video_editing', 'Video Project 1', 'Video Editing', 'Tempat untuk karya video editing Anda. Ganti dengan judul dan deskripsi asli.', 0, 8),
(9, 'video_editing', 'Video Project 2', 'Video Editing', 'Tambahkan highlight acara, konten sosial media, atau video dokumentasi.', 0, 9);

INSERT INTO `project_stacks` (`project_id`, `stack_name`) VALUES
(1, 'Figma'),
(1, 'UI/UX'),
(2, 'SwiftUI'),
(2, 'Firestore'),
(2, 'MVVM'),
(3, 'Kotlin'),
(3, 'PostgreSQL'),
(4, 'Figma'),
(4, 'UI/UX'),
(5, 'Figma'),
(5, 'Web design'),
(6, 'HTML'),
(6, 'CSS'),
(6, 'Tailwind'),
(7, 'Laravel'),
(7, 'MySQL'),
(8, 'CapCut'),
(9, 'CapCut'),
(9, 'Canva');

INSERT INTO `certificates` (`title`, `issuer`, `issued_year`, `sort_order`) VALUES
('Nama Sertifikat 1', 'Penerbit', '2025', 1),
('Nama Sertifikat 2', 'Penerbit', '2025', 2),
('Nama Sertifikat 3', 'Penerbit', '2025', 3),
('Nama Sertifikat 4', 'Penerbit', '2025', 4);

INSERT INTO `technologies` (`name`, `sort_order`) VALUES
('HTML', 1),
('CSS', 2),
('Tailwind', 3),
('TypeScript', 4),
('Java', 5),
('Kotlin', 6),
('Swift', 7),
('Python', 8),
('Laravel', 9),
('Express JS', 10),
('MySQL', 11),
('Firebase', 12);

INSERT INTO `tools_soft_skills` (`name`, `type`, `sort_order`) VALUES
('Figma', 'tool', 1),
('Canva', 'tool', 2),
('CapCut', 'tool', 3),
('Google Workspace', 'tool', 4),
('Teamwork', 'soft_skill', 5),
('Organized', 'soft_skill', 6),
('Active listening', 'soft_skill', 7);
