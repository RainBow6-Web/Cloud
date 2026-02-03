// Controller pour les travaux routiers
const roadWorksRepository = require('../db/roadworks.repository');

class RoadWorksController {

    // ==================== GET - Liste des travaux ====================
    async getAll(req, res) {
        try {
            const filters = {
                status: req.query.status,
                work_type: req.query.work_type,
                district: req.query.district,
                impact_level: req.query.impact_level,
                road_blocked: req.query.road_blocked === 'true' ? true : 
                              req.query.road_blocked === 'false' ? false : undefined
            };

            const works = await roadWorksRepository.findAll(filters);

            res.status(200).json({
                success: true,
                message: `${works.length} travaux trouvés`,
                data: works
            });
        } catch (error) {
            console.error('Erreur getAll:', error);
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // ==================== GET - Travail par ID ====================
    async getById(req, res) {
        try {
            const { id } = req.params;
            const work = await roadWorksRepository.findById(id);

            if (!work) {
                return res.status(404).json({ 
                    success: false, 
                    message: 'Travail non trouvé' 
                });
            }

            // Récupérer les mises à jour et commentaires
            const updates = await roadWorksRepository.getUpdates(id);
            const comments = await roadWorksRepository.getComments(id);

            res.status(200).json({
                success: true,
                data: {
                    ...work,
                    updates,
                    comments
                }
            });
        } catch (error) {
            console.error('Erreur getById:', error);
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // ==================== GET - Travaux par zone ====================
    async getByBounds(req, res) {
        try {
            const { minLat, maxLat, minLng, maxLng } = req.query;

            if (!minLat || !maxLat || !minLng || !maxLng) {
                return res.status(400).json({
                    success: false,
                    message: 'Paramètres manquants: minLat, maxLat, minLng, maxLng'
                });
            }

            const works = await roadWorksRepository.findByBounds(
                parseFloat(minLat),
                parseFloat(maxLat),
                parseFloat(minLng),
                parseFloat(maxLng)
            );

            res.status(200).json({
                success: true,
                message: `${works.length} travaux dans la zone`,
                data: works
            });
        } catch (error) {
            console.error('Erreur getByBounds:', error);
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // ==================== GET - Statistiques ====================
    async getStats(req, res) {
        try {
            const stats = await roadWorksRepository.getStats();

            res.status(200).json({
                success: true,
                data: {
                    total: parseInt(stats.total),
                    byStatus: {
                        planned: parseInt(stats.planned),
                        in_progress: parseInt(stats.in_progress),
                        completed: parseInt(stats.completed),
                        suspended: parseInt(stats.suspended)
                    },
                    roadsBlocked: parseInt(stats.roads_blocked),
                    criticalWorks: parseInt(stats.critical),
                    highImpactWorks: parseInt(stats.high_impact)
                }
            });
        } catch (error) {
            console.error('Erreur getStats:', error);
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // ==================== POST - Créer un travail (Manager) ====================
    async create(req, res) {
        try {
            const { 
                title, description, latitude, longitude, address, district,
                work_type, status, progress_percent, start_date, estimated_end_date,
                road_blocked, detour_info, impact_level, contractor, contact_phone
            } = req.body;

            // Validation
            if (!title || !latitude || !longitude || !work_type) {
                return res.status(400).json({
                    success: false,
                    message: 'Champs requis: title, latitude, longitude, work_type'
                });
            }

            // Valider le type de travaux
            const validTypes = ['construction', 'rehabilitation', 'maintenance', 'emergency'];
            if (!validTypes.includes(work_type)) {
                return res.status(400).json({
                    success: false,
                    message: `Type invalide. Valeurs acceptées: ${validTypes.join(', ')}`
                });
            }

            const work = await roadWorksRepository.create({
                title, description, latitude, longitude, address, district,
                work_type, status, progress_percent, start_date, estimated_end_date,
                road_blocked, detour_info, impact_level, contractor, contact_phone,
                created_by: req.user?.id || null
            });

            res.status(201).json({
                success: true,
                message: 'Travail créé avec succès',
                data: work
            });
        } catch (error) {
            console.error('Erreur create:', error);
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // ==================== PUT - Mettre à jour un travail (Manager) ====================
    async update(req, res) {
        try {
            const { id } = req.params;

            // Vérifier si le travail existe
            const existing = await roadWorksRepository.findById(id);
            if (!existing) {
                return res.status(404).json({
                    success: false,
                    message: 'Travail non trouvé'
                });
            }

            const work = await roadWorksRepository.update(id, req.body);

            res.status(200).json({
                success: true,
                message: 'Travail mis à jour avec succès',
                data: work
            });
        } catch (error) {
            console.error('Erreur update:', error);
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // ==================== PATCH - Mettre à jour le statut (Manager) ====================
    async updateStatus(req, res) {
        try {
            const { id } = req.params;
            const { status, progress_percent } = req.body;

            // Valider le statut
            const validStatuses = ['planned', 'in_progress', 'completed', 'suspended'];
            if (!validStatuses.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: `Statut invalide. Valeurs acceptées: ${validStatuses.join(', ')}`
                });
            }

            const work = await roadWorksRepository.updateStatus(id, status, progress_percent);

            if (!work) {
                return res.status(404).json({
                    success: false,
                    message: 'Travail non trouvé'
                });
            }

            res.status(200).json({
                success: true,
                message: `Statut mis à jour: ${status}`,
                data: work
            });
        } catch (error) {
            console.error('Erreur updateStatus:', error);
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // ==================== DELETE - Supprimer un travail (Manager) ====================
    async delete(req, res) {
        try {
            const { id } = req.params;

            const deleted = await roadWorksRepository.delete(id);

            if (!deleted) {
                return res.status(404).json({
                    success: false,
                    message: 'Travail non trouvé'
                });
            }

            res.status(200).json({
                success: true,
                message: 'Travail supprimé avec succès',
                data: deleted
            });
        } catch (error) {
            console.error('Erreur delete:', error);
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // ==================== POST - Ajouter une mise à jour (Manager) ====================
    async addUpdate(req, res) {
        try {
            const { id } = req.params;
            const { update_text, photo_url } = req.body;

            if (!update_text) {
                return res.status(400).json({
                    success: false,
                    message: 'Le texte de mise à jour est requis'
                });
            }

            // Vérifier que le travail existe
            const work = await roadWorksRepository.findById(id);
            if (!work) {
                return res.status(404).json({
                    success: false,
                    message: 'Travail non trouvé'
                });
            }

            const update = await roadWorksRepository.addUpdate(
                id, update_text, photo_url, req.user?.id || null
            );

            res.status(201).json({
                success: true,
                message: 'Mise à jour ajoutée',
                data: update
            });
        } catch (error) {
            console.error('Erreur addUpdate:', error);
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // ==================== POST - Ajouter un commentaire (Visiteur) ====================
    async addComment(req, res) {
        try {
            const { id } = req.params;
            const { comment_text, is_complaint } = req.body;

            if (!comment_text) {
                return res.status(400).json({
                    success: false,
                    message: 'Le texte du commentaire est requis'
                });
            }

            // Vérifier que le travail existe
            const work = await roadWorksRepository.findById(id);
            if (!work) {
                return res.status(404).json({
                    success: false,
                    message: 'Travail non trouvé'
                });
            }

            const comment = await roadWorksRepository.addComment(
                id, req.user?.id || null, comment_text, is_complaint || false
            );

            res.status(201).json({
                success: true,
                message: 'Commentaire ajouté',
                data: comment
            });
        } catch (error) {
            console.error('Erreur addComment:', error);
            res.status(500).json({ success: false, message: error.message });
        }
    }

    // ==================== GET - Commentaires d'un travail ====================
    async getComments(req, res) {
        try {
            const { id } = req.params;
            const comments = await roadWorksRepository.getComments(id);

            res.status(200).json({
                success: true,
                data: comments
            });
        } catch (error) {
            console.error('Erreur getComments:', error);
            res.status(500).json({ success: false, message: error.message });
        }
    }
}

module.exports = new RoadWorksController();
