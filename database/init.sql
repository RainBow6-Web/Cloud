-- ============================================================
-- Script d'initialisation de la base de données PostgreSQL
-- Projet Cloud P17 - Suivi des Travaux Routiers Antananarivo
-- ============================================================

-- ============================================================
-- Table: users
-- Description: Utilisateurs (visiteurs et managers)
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    uid VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    display_name VARCHAR(255),
    role VARCHAR(50) DEFAULT 'visitor',  -- 'visitor' ou 'manager'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    login_attempts INT DEFAULT 0,
    blocked_until TIMESTAMP NULL
);

-- ============================================================
-- Table: road_works
-- Description: Travaux routiers avec localisation géographique
-- ============================================================
CREATE TABLE IF NOT EXISTS road_works (
    id SERIAL PRIMARY KEY,
    
    -- Informations générales
    title VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Localisation
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    address VARCHAR(500),
    district VARCHAR(100),  -- Quartier/Fokontany
    
    -- Type de travaux
    work_type VARCHAR(100) NOT NULL,  -- 'construction', 'rehabilitation', 'maintenance', 'emergency'
    
    -- Statut
    status VARCHAR(50) DEFAULT 'planned',  -- 'planned', 'in_progress', 'completed', 'suspended'
    progress_percent INT DEFAULT 0,  -- 0-100
    
    -- Dates
    start_date DATE,
    estimated_end_date DATE,
    actual_end_date DATE,
    
    -- Impact
    road_blocked BOOLEAN DEFAULT false,
    detour_info TEXT,
    impact_level VARCHAR(20) DEFAULT 'medium',  -- 'low', 'medium', 'high', 'critical'
    
    -- Responsable
    contractor VARCHAR(255),
    contact_phone VARCHAR(50),
    
    -- Métadonnées
    created_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- Table: work_updates
-- Description: Historique des mises à jour des travaux
-- ============================================================
CREATE TABLE IF NOT EXISTS work_updates (
    id SERIAL PRIMARY KEY,
    road_work_id INT REFERENCES road_works(id) ON DELETE CASCADE,
    update_text TEXT NOT NULL,
    photo_url VARCHAR(500),
    updated_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- Table: work_comments
-- Description: Commentaires des visiteurs sur les travaux
-- ============================================================
CREATE TABLE IF NOT EXISTS work_comments (
    id SERIAL PRIMARY KEY,
    road_work_id INT REFERENCES road_works(id) ON DELETE CASCADE,
    user_id INT REFERENCES users(id),
    comment_text TEXT NOT NULL,
    is_complaint BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- Commentaires sur les tables
-- ============================================================
COMMENT ON TABLE users IS 'Utilisateurs: visiteurs et managers';
COMMENT ON TABLE road_works IS 'Travaux routiers avec géolocalisation';
COMMENT ON TABLE work_updates IS 'Historique des mises à jour des travaux';
COMMENT ON TABLE work_comments IS 'Commentaires et plaintes des visiteurs';

COMMENT ON COLUMN users.role IS 'Role: visitor (lecture seule) ou manager (CRUD)';
COMMENT ON COLUMN road_works.work_type IS 'Type: construction, rehabilitation, maintenance, emergency';
COMMENT ON COLUMN road_works.status IS 'Statut: planned, in_progress, completed, suspended';
COMMENT ON COLUMN road_works.impact_level IS 'Impact: low, medium, high, critical';

-- ============================================================
-- Index pour les performances
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_road_works_status ON road_works(status);
CREATE INDEX IF NOT EXISTS idx_road_works_location ON road_works(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_road_works_district ON road_works(district);
CREATE INDEX IF NOT EXISTS idx_work_updates_road_work ON work_updates(road_work_id);

-- ============================================================
-- Trigger pour updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_road_works_updated_at ON road_works;
CREATE TRIGGER update_road_works_updated_at
    BEFORE UPDATE ON road_works FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- Données de test - Travaux à Antananarivo
-- ============================================================
INSERT INTO road_works (title, description, latitude, longitude, address, district, work_type, status, progress_percent, start_date, estimated_end_date, road_blocked, detour_info, impact_level, contractor)
VALUES 
    ('Rehabilitation Route Analakely', 'Réfection complete de la chaussee et trottoirs', -18.9117, 47.5264, 'Avenue de l''Independance', 'Analakely', 'rehabilitation', 'in_progress', 45, '2026-01-15', '2026-03-30', true, 'Deviation par Rue Rainitovo', 'high', 'Colas Madagascar'),
    
    ('Construction pont Anosibe', 'Nouveau pont pour desengorger le trafic', -18.9350, 47.5150, 'Carrefour Anosibe', 'Anosibe', 'construction', 'in_progress', 30, '2025-11-01', '2026-06-30', false, NULL, 'medium', 'SOGEA SATOM'),
    
    ('Maintenance Route Digue', 'Reparation des nids de poule', -18.8950, 47.5220, 'Route de la Digue', 'Andohalo', 'maintenance', 'planned', 0, '2026-02-10', '2026-02-20', false, NULL, 'low', 'EGMJ'),
    
    ('Urgence Effondrement Isotry', 'Reparation urgente suite effondrement', -18.9080, 47.5180, 'Rue Isotry', 'Isotry', 'emergency', 'in_progress', 80, '2026-01-28', '2026-02-05', true, 'Route completement fermee - Passer par Behoririka', 'critical', 'Commune Urbaine'),
    
    ('elargissement By-pass Nord', 'elargissement à 2x2 voies', -18.8650, 47.5100, 'Route By-pass Nord', 'Ankadikely', 'construction', 'in_progress', 60, '2025-08-01', '2026-04-15', false, 'Circulation alternee', 'medium', 'Razel-Bec'),
    
    ('Refection Tunnel Ambanidia', 'Renforcement structure et eclairage', -18.9200, 47.5350, 'Tunnel Ambanidia', 'Ambanidia', 'rehabilitation', 'completed', 100, '2025-12-01', '2026-01-20', false, NULL, 'low', 'Colas Madagascar'),
    
    ('Pavage Ruelle Ankasina', 'Pavage et drainage', -18.8880, 47.5420, 'Ruelle principale Ankasina', 'Ankasina', 'construction', 'planned', 0, '2026-03-01', '2026-04-30', false, NULL, 'low', 'Entreprise locale')
ON CONFLICT DO NOTHING;

-- ============================================================
-- Creer un manager par défaut
-- ============================================================
-- Note: Le mot de passe sera hashé par l'application
-- INSERT INTO users (uid, email, password, display_name, role)
-- VALUES ('manager-001', 'manager@antananarivo.mg', 'hashed_password', 'Admin Manager', 'manager');

DO $$
BEGIN
    RAISE NOTICE '✅ Base de données initialisée avec succes!';
    RAISE NOTICE '📊 Tables créées: users, road_works, work_updates, work_comments';
    RAISE NOTICE '🛣️ Données de test: 7 travaux routiers à Antananarivo';
END $$;
