// Repository pour les travaux routiers
const { pool } = require('../config/postgres');

class RoadWorksRepository {
    
    // ==================== READ ====================
    
    /**
     * Récupérer tous les travaux avec filtres optionnels
     */
    async findAll(filters = {}) {
        let query = `
            SELECT rw.*, u.display_name as created_by_name
            FROM road_works rw
            LEFT JOIN users u ON rw.created_by = u.id
            WHERE 1=1
        `;
        const params = [];
        let paramIndex = 1;

        // Filtres
        if (filters.status) {
            query += ` AND rw.status = $${paramIndex++}`;
            params.push(filters.status);
        }
        if (filters.work_type) {
            query += ` AND rw.work_type = $${paramIndex++}`;
            params.push(filters.work_type);
        }
        if (filters.district) {
            query += ` AND rw.district ILIKE $${paramIndex++}`;
            params.push(`%${filters.district}%`);
        }
        if (filters.impact_level) {
            query += ` AND rw.impact_level = $${paramIndex++}`;
            params.push(filters.impact_level);
        }
        if (filters.road_blocked !== undefined) {
            query += ` AND rw.road_blocked = $${paramIndex++}`;
            params.push(filters.road_blocked);
        }

        query += ' ORDER BY rw.created_at DESC';

        const result = await pool.query(query, params);
        return result.rows;
    }

    /**
     * Récupérer un travail par ID
     */
    async findById(id) {
        const query = `
            SELECT rw.*, u.display_name as created_by_name
            FROM road_works rw
            LEFT JOIN users u ON rw.created_by = u.id
            WHERE rw.id = $1
        `;
        const result = await pool.query(query, [id]);
        return result.rows[0] || null;
    }

    /**
     * Récupérer les travaux par zone géographique (bounding box)
     */
    async findByBounds(minLat, maxLat, minLng, maxLng) {
        const query = `
            SELECT * FROM road_works
            WHERE latitude BETWEEN $1 AND $2
            AND longitude BETWEEN $3 AND $4
            ORDER BY impact_level DESC, created_at DESC
        `;
        const result = await pool.query(query, [minLat, maxLat, minLng, maxLng]);
        return result.rows;
    }

    /**
     * Récupérer les statistiques
     */
    async getStats() {
        const query = `
            SELECT 
                COUNT(*) as total,
                COUNT(*) FILTER (WHERE status = 'planned') as planned,
                COUNT(*) FILTER (WHERE status = 'in_progress') as in_progress,
                COUNT(*) FILTER (WHERE status = 'completed') as completed,
                COUNT(*) FILTER (WHERE status = 'suspended') as suspended,
                COUNT(*) FILTER (WHERE road_blocked = true) as roads_blocked,
                COUNT(*) FILTER (WHERE impact_level = 'critical') as critical,
                COUNT(*) FILTER (WHERE impact_level = 'high') as high_impact
            FROM road_works
        `;
        const result = await pool.query(query);
        return result.rows[0];
    }

    // ==================== CREATE ====================
    
    /**
     * Créer un nouveau travail
     */
    async create(data) {
        const query = `
            INSERT INTO road_works (
                title, description, latitude, longitude, address, district,
                work_type, status, progress_percent, start_date, estimated_end_date,
                road_blocked, detour_info, impact_level, contractor, contact_phone, created_by
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
            RETURNING *
        `;
        const params = [
            data.title,
            data.description || null,
            data.latitude,
            data.longitude,
            data.address || null,
            data.district || null,
            data.work_type,
            data.status || 'planned',
            data.progress_percent || 0,
            data.start_date || null,
            data.estimated_end_date || null,
            data.road_blocked || false,
            data.detour_info || null,
            data.impact_level || 'medium',
            data.contractor || null,
            data.contact_phone || null,
            data.created_by || null
        ];
        
        const result = await pool.query(query, params);
        return result.rows[0];
    }

    // ==================== UPDATE ====================
    
    /**
     * Mettre à jour un travail
     */
    async update(id, data) {
        const fields = [];
        const params = [];
        let paramIndex = 1;

        // Champs modifiables
        const allowedFields = [
            'title', 'description', 'latitude', 'longitude', 'address', 'district',
            'work_type', 'status', 'progress_percent', 'start_date', 'estimated_end_date',
            'actual_end_date', 'road_blocked', 'detour_info', 'impact_level', 
            'contractor', 'contact_phone'
        ];

        for (const field of allowedFields) {
            if (data[field] !== undefined) {
                fields.push(`${field} = $${paramIndex++}`);
                params.push(data[field]);
            }
        }

        if (fields.length === 0) {
            return this.findById(id);
        }

        params.push(id);
        const query = `
            UPDATE road_works 
            SET ${fields.join(', ')}
            WHERE id = $${paramIndex}
            RETURNING *
        `;

        const result = await pool.query(query, params);
        return result.rows[0];
    }

    /**
     * Mettre à jour le statut
     */
    async updateStatus(id, status, progress_percent = null) {
        let query = 'UPDATE road_works SET status = $1';
        const params = [status];
        
        if (progress_percent !== null) {
            query += ', progress_percent = $2 WHERE id = $3 RETURNING *';
            params.push(progress_percent, id);
        } else {
            query += ' WHERE id = $2 RETURNING *';
            params.push(id);
        }

        // Si complété, mettre la date de fin réelle
        if (status === 'completed') {
            query = `
                UPDATE road_works 
                SET status = $1, progress_percent = 100, actual_end_date = CURRENT_DATE
                WHERE id = $2 RETURNING *
            `;
            const result = await pool.query(query, [status, id]);
            return result.rows[0];
        }

        const result = await pool.query(query, params);
        return result.rows[0];
    }

    // ==================== DELETE ====================
    
    /**
     * Supprimer un travail
     */
    async delete(id) {
        const query = 'DELETE FROM road_works WHERE id = $1 RETURNING *';
        const result = await pool.query(query, [id]);
        return result.rows[0];
    }

    // ==================== UPDATES/COMMENTS ====================
    
    /**
     * Ajouter une mise à jour
     */
    async addUpdate(roadWorkId, updateText, photoUrl, updatedBy) {
        const query = `
            INSERT INTO work_updates (road_work_id, update_text, photo_url, updated_by)
            VALUES ($1, $2, $3, $4) RETURNING *
        `;
        const result = await pool.query(query, [roadWorkId, updateText, photoUrl, updatedBy]);
        return result.rows[0];
    }

    /**
     * Récupérer les mises à jour d'un travail
     */
    async getUpdates(roadWorkId) {
        const query = `
            SELECT wu.*, u.display_name as updated_by_name
            FROM work_updates wu
            LEFT JOIN users u ON wu.updated_by = u.id
            WHERE wu.road_work_id = $1
            ORDER BY wu.created_at DESC
        `;
        const result = await pool.query(query, [roadWorkId]);
        return result.rows;
    }

    /**
     * Ajouter un commentaire
     */
    async addComment(roadWorkId, userId, commentText, isComplaint = false) {
        const query = `
            INSERT INTO work_comments (road_work_id, user_id, comment_text, is_complaint)
            VALUES ($1, $2, $3, $4) RETURNING *
        `;
        const result = await pool.query(query, [roadWorkId, userId, commentText, isComplaint]);
        return result.rows[0];
    }

    /**
     * Récupérer les commentaires d'un travail
     */
    async getComments(roadWorkId) {
        const query = `
            SELECT wc.*, u.display_name as user_name
            FROM work_comments wc
            LEFT JOIN users u ON wc.user_id = u.id
            WHERE wc.road_work_id = $1
            ORDER BY wc.created_at DESC
        `;
        const result = await pool.query(query, [roadWorkId]);
        return result.rows;
    }
}

module.exports = new RoadWorksRepository();
