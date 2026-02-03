// Routes pour les travaux routiers
const express = require('express');
const router = express.Router();
const roadWorksController = require('../controllers/roadworks.controller');

/**
 * @swagger
 * tags:
 *   - name: Travaux Routiers
 *     description: Gestion des travaux routiers à Antananarivo
 *   - name: Travaux - Visiteur
 *     description: Endpoints accessibles aux visiteurs (lecture seule)
 *   - name: Travaux - Manager
 *     description: Endpoints réservés aux managers (CRUD complet)
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     RoadWork:
 *       type: object
 *       required:
 *         - title
 *         - latitude
 *         - longitude
 *         - work_type
 *       properties:
 *         id:
 *           type: integer
 *           description: ID auto-généré
 *         title:
 *           type: string
 *           description: Titre du travail
 *           example: "Réhabilitation Route Analakely"
 *         description:
 *           type: string
 *           description: Description détaillée
 *         latitude:
 *           type: number
 *           format: double
 *           example: -18.9117
 *         longitude:
 *           type: number
 *           format: double
 *           example: 47.5264
 *         address:
 *           type: string
 *           example: "Avenue de l'Indépendance"
 *         district:
 *           type: string
 *           description: Quartier/Fokontany
 *           example: "Analakely"
 *         work_type:
 *           type: string
 *           enum: [construction, rehabilitation, maintenance, emergency]
 *           example: "rehabilitation"
 *         status:
 *           type: string
 *           enum: [planned, in_progress, completed, suspended]
 *           default: planned
 *         progress_percent:
 *           type: integer
 *           minimum: 0
 *           maximum: 100
 *           default: 0
 *         start_date:
 *           type: string
 *           format: date
 *         estimated_end_date:
 *           type: string
 *           format: date
 *         actual_end_date:
 *           type: string
 *           format: date
 *         road_blocked:
 *           type: boolean
 *           default: false
 *         detour_info:
 *           type: string
 *           description: Information sur la déviation
 *         impact_level:
 *           type: string
 *           enum: [low, medium, high, critical]
 *           default: medium
 *         contractor:
 *           type: string
 *           description: Entreprise responsable
 *         contact_phone:
 *           type: string
 *         created_at:
 *           type: string
 *           format: date-time
 *         updated_at:
 *           type: string
 *           format: date-time
 */

// ==================== ROUTES VISITEUR (GET) ====================

/**
 * @swagger
 * /api/roadworks:
 *   get:
 *     summary: Liste tous les travaux routiers
 *     description: Récupère la liste des travaux avec filtres optionnels
 *     tags: [Travaux - Visiteur]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [planned, in_progress, completed, suspended]
 *         description: Filtrer par statut
 *       - in: query
 *         name: work_type
 *         schema:
 *           type: string
 *           enum: [construction, rehabilitation, maintenance, emergency]
 *         description: Filtrer par type de travaux
 *       - in: query
 *         name: district
 *         schema:
 *           type: string
 *         description: Filtrer par quartier
 *       - in: query
 *         name: impact_level
 *         schema:
 *           type: string
 *           enum: [low, medium, high, critical]
 *         description: Filtrer par niveau d'impact
 *       - in: query
 *         name: road_blocked
 *         schema:
 *           type: boolean
 *         description: Filtrer les routes bloquées
 *     responses:
 *       200:
 *         description: Liste des travaux
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/RoadWork'
 */
router.get('/', roadWorksController.getAll);

/**
 * @swagger
 * /api/roadworks/stats:
 *   get:
 *     summary: Statistiques des travaux
 *     description: Récupère les statistiques globales des travaux routiers
 *     tags: [Travaux - Visiteur]
 *     responses:
 *       200:
 *         description: Statistiques
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                     byStatus:
 *                       type: object
 *                       properties:
 *                         planned:
 *                           type: integer
 *                         in_progress:
 *                           type: integer
 *                         completed:
 *                           type: integer
 *                         suspended:
 *                           type: integer
 *                     roadsBlocked:
 *                       type: integer
 *                     criticalWorks:
 *                       type: integer
 */
router.get('/stats', roadWorksController.getStats);

/**
 * @swagger
 * /api/roadworks/bounds:
 *   get:
 *     summary: Travaux par zone géographique
 *     description: Récupère les travaux dans une zone délimitée (bounding box)
 *     tags: [Travaux - Visiteur]
 *     parameters:
 *       - in: query
 *         name: minLat
 *         required: true
 *         schema:
 *           type: number
 *         description: Latitude minimum
 *       - in: query
 *         name: maxLat
 *         required: true
 *         schema:
 *           type: number
 *         description: Latitude maximum
 *       - in: query
 *         name: minLng
 *         required: true
 *         schema:
 *           type: number
 *         description: Longitude minimum
 *       - in: query
 *         name: maxLng
 *         required: true
 *         schema:
 *           type: number
 *         description: Longitude maximum
 *     responses:
 *       200:
 *         description: Travaux dans la zone
 */
router.get('/bounds', roadWorksController.getByBounds);

/**
 * @swagger
 * /api/roadworks/{id}:
 *   get:
 *     summary: Détails d'un travail
 *     description: Récupère les détails complets d'un travail avec ses mises à jour et commentaires
 *     tags: [Travaux - Visiteur]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID du travail
 *     responses:
 *       200:
 *         description: Détails du travail
 *       404:
 *         description: Travail non trouvé
 */
router.get('/:id', roadWorksController.getById);

/**
 * @swagger
 * /api/roadworks/{id}/comments:
 *   get:
 *     summary: Commentaires d'un travail
 *     tags: [Travaux - Visiteur]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Liste des commentaires
 */
router.get('/:id/comments', roadWorksController.getComments);

/**
 * @swagger
 * /api/roadworks/{id}/comments:
 *   post:
 *     summary: Ajouter un commentaire (Visiteur)
 *     description: Permet à un visiteur de commenter ou signaler un problème
 *     tags: [Travaux - Visiteur]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - comment_text
 *             properties:
 *               comment_text:
 *                 type: string
 *                 example: "Les travaux avancent bien!"
 *               is_complaint:
 *                 type: boolean
 *                 default: false
 *                 description: S'il s'agit d'une plainte
 *     responses:
 *       201:
 *         description: Commentaire ajouté
 */
router.post('/:id/comments', roadWorksController.addComment);

// ==================== ROUTES MANAGER (CRUD) ====================

/**
 * @swagger
 * /api/roadworks:
 *   post:
 *     summary: Créer un travail (Manager)
 *     description: Crée un nouveau travail routier
 *     tags: [Travaux - Manager]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - latitude
 *               - longitude
 *               - work_type
 *             properties:
 *               title:
 *                 type: string
 *                 example: "Nouveau chantier Ankorondrano"
 *               description:
 *                 type: string
 *               latitude:
 *                 type: number
 *                 example: -18.8850
 *               longitude:
 *                 type: number
 *                 example: 47.5250
 *               address:
 *                 type: string
 *               district:
 *                 type: string
 *               work_type:
 *                 type: string
 *                 enum: [construction, rehabilitation, maintenance, emergency]
 *               status:
 *                 type: string
 *                 enum: [planned, in_progress, completed, suspended]
 *               start_date:
 *                 type: string
 *                 format: date
 *               estimated_end_date:
 *                 type: string
 *                 format: date
 *               road_blocked:
 *                 type: boolean
 *               detour_info:
 *                 type: string
 *               impact_level:
 *                 type: string
 *                 enum: [low, medium, high, critical]
 *               contractor:
 *                 type: string
 *               contact_phone:
 *                 type: string
 *     responses:
 *       201:
 *         description: Travail créé
 *       400:
 *         description: Données invalides
 */
router.post('/', roadWorksController.create);

/**
 * @swagger
 * /api/roadworks/{id}:
 *   put:
 *     summary: Modifier un travail (Manager)
 *     description: Met à jour les informations d'un travail
 *     tags: [Travaux - Manager]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RoadWork'
 *     responses:
 *       200:
 *         description: Travail mis à jour
 *       404:
 *         description: Travail non trouvé
 */
router.put('/:id', roadWorksController.update);

/**
 * @swagger
 * /api/roadworks/{id}/status:
 *   patch:
 *     summary: Modifier le statut (Manager)
 *     description: Met à jour rapidement le statut et la progression
 *     tags: [Travaux - Manager]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [planned, in_progress, completed, suspended]
 *               progress_percent:
 *                 type: integer
 *                 minimum: 0
 *                 maximum: 100
 *     responses:
 *       200:
 *         description: Statut mis à jour
 */
router.patch('/:id/status', roadWorksController.updateStatus);

/**
 * @swagger
 * /api/roadworks/{id}:
 *   delete:
 *     summary: Supprimer un travail (Manager)
 *     description: Supprime définitivement un travail
 *     tags: [Travaux - Manager]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Travail supprimé
 *       404:
 *         description: Travail non trouvé
 */
router.delete('/:id', roadWorksController.delete);

/**
 * @swagger
 * /api/roadworks/{id}/updates:
 *   post:
 *     summary: Ajouter une mise à jour (Manager)
 *     description: Ajoute une mise à jour avec photo optionnelle
 *     tags: [Travaux - Manager]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - update_text
 *             properties:
 *               update_text:
 *                 type: string
 *                 example: "Phase 2 commencée - pose des trottoirs"
 *               photo_url:
 *                 type: string
 *                 example: "https://example.com/photo.jpg"
 *     responses:
 *       201:
 *         description: Mise à jour ajoutée
 */
router.post('/:id/updates', roadWorksController.addUpdate);

module.exports = router;
