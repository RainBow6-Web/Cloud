const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');

/**
 * @swagger
 * /api/auth/register:
 *   get:
 *     summary: Inscription d'un nouvel utilisateur
 *     description: Crée un nouveau compte utilisateur avec Firebase ou PostgreSQL (fallback automatique)
 *     tags: [Authentification]
 *     parameters:
 *       - in: query
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *         description: Adresse email de l'utilisateur
 *         example: user@example.com
 *       - in: query
 *         name: password
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 6
 *         description: Mot de passe (minimum 6 caractères)
 *         example: password123
 *       - in: query
 *         name: displayName
 *         schema:
 *           type: string
 *         description: Nom d'affichage de l'utilisateur
 *         example: John Doe
 *     responses:
 *       201:
 *         description: Inscription réussie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example:
 *               success: true
 *               message: Inscription réussie
 *               provider: firebase
 *               data:
 *                 uid: abc123xyz456
 *                 email: user@example.com
 *                 displayName: John Doe
 *       400:
 *         description: Données invalides ou utilisateur existant
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               emailManquant:
 *                 summary: Email manquant
 *                 value:
 *                   success: false
 *                   message: Email et mot de passe requis
 *               passwordTropCourt:
 *                 summary: Mot de passe trop court
 *                 value:
 *                   success: false
 *                   message: Le mot de passe doit contenir au moins 6 caractères
 *               utilisateurExistant:
 *                 summary: Utilisateur déjà existant
 *                 value:
 *                   success: false
 *                   message: Un utilisateur avec cet email existe déjà
 *               emailInvalide:
 *                 summary: Format email invalide
 *                 value:
 *                   success: false
 *                   message: Le format de l'email est invalide
 */
router.get('/register', authController.register);

/**
 * @swagger
 * /api/auth/login:
 *   get:
 *     summary: Connexion d'un utilisateur
 *     description: Authentifie un utilisateur avec son email et mot de passe
 *     tags: [Authentification]
 *     parameters:
 *       - in: query
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *         description: Adresse email de l'utilisateur
 *         example: user@example.com
 *       - in: query
 *         name: password
 *         required: true
 *         schema:
 *           type: string
 *         description: Mot de passe de l'utilisateur
 *         example: password123
 *     responses:
 *       200:
 *         description: Connexion réussie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example:
 *               success: true
 *               message: Connexion réussie
 *               provider: firebase
 *               data:
 *                 uid: abc123xyz456
 *                 email: user@example.com
 *                 token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *       400:
 *         description: Données manquantes
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               message: Email et mot de passe requis
 *       401:
 *         description: Identifiants invalides ou compte bloqué
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               utilisateurNonTrouve:
 *                 summary: Utilisateur non trouvé
 *                 value:
 *                   success: false
 *                   message: Utilisateur non trouvé
 *               motDePasseIncorrect:
 *                 summary: Mot de passe incorrect
 *                 value:
 *                   success: false
 *                   message: Email ou mot de passe incorrect
 *               compteBloque:
 *                 summary: Compte bloqué
 *                 value:
 *                   success: false
 *                   message: "Compte bloqué : trop de tentatives de connexion"
 */
router.get('/login', authController.login);

/**
 * @swagger
 * /api/auth/update/{uid}:
 *   get:
 *     summary: Mettre à jour un utilisateur
 *     description: Met à jour les informations d'un utilisateur existant
 *     tags: [Authentification]
 *     parameters:
 *       - in: path
 *         name: uid
 *         required: true
 *         schema:
 *           type: string
 *         description: UID de l'utilisateur
 *         example: abc123xyz456
 *       - in: query
 *         name: email
 *         schema:
 *           type: string
 *           format: email
 *         description: Nouvelle adresse email
 *         example: newemail@example.com
 *       - in: query
 *         name: displayName
 *         schema:
 *           type: string
 *         description: Nouveau nom d'affichage
 *         example: Jane Doe
 *       - in: query
 *         name: password
 *         schema:
 *           type: string
 *         description: Nouveau mot de passe
 *         example: newpassword123
 *     responses:
 *       200:
 *         description: Mise à jour réussie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *       400:
 *         description: Données invalides
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               uidManquant:
 *                 summary: UID manquant
 *                 value:
 *                   success: false
 *                   message: UID utilisateur requis
 *               utilisateurNonTrouve:
 *                 summary: Utilisateur non trouvé
 *                 value:
 *                   success: false
 *                   message: Utilisateur non trouvé
 *               emailDejaUtilise:
 *                 summary: Email déjà utilisé
 *                 value:
 *                   success: false
 *                   message: Cet email est déjà utilisé par un autre compte
 */
router.get('/update/:uid', authController.updateUser);

/**
 * @swagger
 * /api/auth/users:
 *   get:
 *     summary: Liste de tous les utilisateurs
 *     description: Récupère la liste complète de tous les utilisateurs enregistrés
 *     tags: [Authentification]
 *     responses:
 *       200:
 *         description: Liste récupérée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Liste des utilisateurs
 *                 data:
 *                   type: object
 *                   properties:
 *                     users:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/User'
 *                     count:
 *                       type: integer
 *                       example: 5
 *       500:
 *         description: Erreur serveur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               erreurConnexion:
 *                 summary: Erreur de connexion à la base de données
 *                 value:
 *                   success: false
 *                   message: Erreur de connexion à la base de données
 *               erreurFirebase:
 *                 summary: Erreur Firebase
 *                 value:
 *                   success: false
 *                   message: Erreur lors de la récupération des utilisateurs Firebase
 */
router.get('/users', authController.listUsers);

/**
 * @swagger
 * /api/auth/reset-login/{uid}:
 *   get:
 *     summary: Réinitialiser le blocage d'un utilisateur
 *     description: |
 *       Réinitialise le compteur de tentatives de connexion échouées pour un utilisateur donné.
 *       
 *       **Fonctionnement du blocage:**
 *       - Après X tentatives échouées (configurable, par défaut 3), le compte est bloqué
 *       - Cette API permet de débloquer un utilisateur manuellement
 *       - Remet le compteur à 0 et supprime la date de blocage
 *       
 *       **Cas d'usage:**
 *       - Utilisateur légitime ayant oublié son mot de passe
 *       - Réinitialisation après changement de mot de passe
 *       - Support client pour débloquer un compte
 *     tags: [Sécurité]
 *     parameters:
 *       - in: path
 *         name: uid
 *         required: true
 *         schema:
 *           type: string
 *         description: UID de l'utilisateur à débloquer
 *         example: f47ac10b-58cc-4372-a567-0e02b2c3d479
 *     responses:
 *       200:
 *         description: Blocage réinitialisé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Blocage réinitialisé
 *                 data:
 *                   type: object
 *                   properties:
 *                     uid:
 *                       type: string
 *                       example: f47ac10b-58cc-4372-a567-0e02b2c3d479
 *                     login_attempts:
 *                       type: integer
 *                       example: 0
 *                     blocked_until:
 *                       type: string
 *                       nullable: true
 *                       example: null
 *       400:
 *         description: UID manquant
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               message: UID requis
 *       500:
 *         description: Erreur serveur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               utilisateurNonTrouve:
 *                 summary: Utilisateur non trouvé
 *                 value:
 *                   success: false
 *                   message: Utilisateur non trouvé
 *               erreurBase:
 *                 summary: Erreur base de données
 *                 value:
 *                   success: false
 *                   message: Erreur lors de la réinitialisation
 */
router.get('/reset-login/:uid', authController.resetLoginAttempts);

/**
 * @swagger
 * /api/auth/config/login-attempts:
 *   get:
 *     summary: Voir la configuration des tentatives de connexion
 *     description: |
 *       Affiche la limite actuelle de tentatives de connexion avant blocage.
 *       
 *       **Valeur par défaut:** 3 tentatives
 *     tags: [Sécurité]
 *     responses:
 *       200:
 *         description: Configuration récupérée
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Configuration des tentatives de connexion
 *                 data:
 *                   type: object
 *                   properties:
 *                     maxLoginAttempts:
 *                       type: integer
 *                       example: 3
 *                     description:
 *                       type: string
 *                       example: Nombre maximum de tentatives de connexion avant blocage du compte
 */
router.get('/config/login-attempts', authController.getLoginAttemptsConfig);

/**
 * @swagger
 * /api/auth/config/login-attempts/set:
 *   get:
 *     summary: Configurer la limite de tentatives de connexion
 *     description: |
 *       Modifie le nombre maximum de tentatives de connexion avant blocage d'un compte.
 *       
 *       **Paramètres:**
 *       - Valeur par défaut: 3
 *       - Valeur minimum: 1
 *       - Valeur maximum: 100
 *       
 *       **Important:** Cette modification affecte tous les utilisateurs et est appliquée immédiatement.
 *     tags: [Sécurité]
 *     parameters:
 *       - in: query
 *         name: limit
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 3
 *         description: Nouvelle limite de tentatives (entre 1 et 100)
 *         example: 5
 *     responses:
 *       200:
 *         description: Limite mise à jour avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Limite de tentatives mise à jour: 5"
 *                 data:
 *                   type: object
 *                   properties:
 *                     maxLoginAttempts:
 *                       type: integer
 *                       example: 5
 *       400:
 *         description: Limite invalide
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               limiteNonNumerique:
 *                 summary: Valeur non numérique
 *                 value:
 *                   success: false
 *                   message: Limite invalide. Doit être un nombre entier.
 *               limiteHorsPlage:
 *                 summary: Valeur hors plage
 *                 value:
 *                   success: false
 *                   message: Limite doit être entre 1 et 100
 */
router.get('/config/login-attempts/set', authController.setLoginAttemptsLimit);

/**
 * @swagger
 * /api/auth/login-status:
 *   get:
 *     summary: Vérifier le statut de blocage d'un compte
 *     description: |
 *       Vérifie si un compte est bloqué et affiche le nombre de tentatives échouées.
 *       
 *       **Fonctionne pour Firebase ET PostgreSQL**
 *     tags: [Sécurité]
 *     parameters:
 *       - in: query
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *         description: Email du compte à vérifier
 *         example: user@example.com
 *     responses:
 *       200:
 *         description: Statut récupéré
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Statut des tentatives de connexion
 *                 data:
 *                   type: object
 *                   properties:
 *                     email:
 *                       type: string
 *                       example: user@example.com
 *                     attempts:
 *                       type: integer
 *                       example: 2
 *                     maxAttempts:
 *                       type: integer
 *                       example: 3
 *                     isBlocked:
 *                       type: boolean
 *                       example: false
 *                     blockedUntil:
 *                       type: string
 *                       nullable: true
 *                       example: null
 *       400:
 *         description: Email manquant
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/login-status', authController.getLoginAttemptsStatus);

/**
 * @swagger
 * /api/auth/reset-login-by-email:
 *   get:
 *     summary: Réinitialiser le blocage par email
 *     description: |
 *       Réinitialise le compteur de tentatives de connexion pour un email donné.
 *       
 *       **Fonctionne pour Firebase ET PostgreSQL** - Utilise le système unifié en mémoire.
 *     tags: [Sécurité]
 *     parameters:
 *       - in: query
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *         description: Email du compte à débloquer
 *         example: user@example.com
 *     responses:
 *       200:
 *         description: Blocage réinitialisé
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Blocage réinitialisé
 *                 data:
 *                   type: object
 *                   properties:
 *                     email:
 *                       type: string
 *                       example: user@example.com
 *                     attempts:
 *                       type: integer
 *                       example: 0
 *       400:
 *         description: Email manquant
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/reset-login-by-email', authController.resetLoginAttemptsByEmail);

/**
 * @swagger
 * /api/auth/status:
 *   get:
 *     summary: Vérifier le statut du provider
 *     description: Retourne le provider actuellement utilisé (Firebase ou PostgreSQL)
 *     tags: [Système]
 *     responses:
 *       200:
 *         description: Statut récupéré avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 provider:
 *                   type: string
 *                   enum: [firebase, postgres]
 *                   example: firebase
 *                 message:
 *                   type: string
 *             examples:
 *               firebase:
 *                 summary: Connecté à Firebase
 *                 value:
 *                   success: true
 *                   provider: firebase
 *                   message: Connecté à Firebase
 *               postgres:
 *                 summary: Mode hors ligne - PostgreSQL
 *                 value:
 *                   success: true
 *                   provider: postgres
 *                   message: Mode hors ligne - PostgreSQL local
 *       500:
 *         description: Erreur serveur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               message: Erreur lors de la vérification du statut
 */
router.get('/status', authController.checkStatus);

/**
 * @swagger
 * /api/auth/firebase/users:
 *   get:
 *     summary: Voir les utilisateurs Firebase
 *     description: Récupère la liste détaillée de tous les utilisateurs stockés sur Firebase (nécessite une connexion Internet)
 *     tags: [Synchronisation]
 *     responses:
 *       200:
 *         description: Liste des utilisateurs Firebase
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Utilisateurs Firebase récupérés
 *                 provider:
 *                   type: string
 *                   example: firebase
 *                 data:
 *                   type: object
 *                   properties:
 *                     users:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           uid:
 *                             type: string
 *                             example: abc123xyz456
 *                           email:
 *                             type: string
 *                             example: user@example.com
 *                           displayName:
 *                             type: string
 *                             example: John Doe
 *                           createdAt:
 *                             type: string
 *                             example: "2026-02-03T10:30:00Z"
 *                     count:
 *                       type: integer
 *                       example: 5
 *       500:
 *         description: Erreur (pas de connexion Internet ou erreur Firebase)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               noInternet:
 *                 summary: Pas de connexion Internet
 *                 value:
 *                   success: false
 *                   message: Connexion Internet requise pour accéder à Firebase
 *               firebaseError:
 *                 summary: Erreur Firebase
 *                 value:
 *                   success: false
 *                   message: "Firebase listAllUsers error: Permission denied"
 */
router.get('/firebase/users', authController.getFirebaseUsers);

/**
 * @swagger
 * /api/auth/postgres/users:
 *   get:
 *     summary: Voir les utilisateurs PostgreSQL
 *     description: Récupère la liste détaillée de tous les utilisateurs stockés en local dans PostgreSQL
 *     tags: [Synchronisation]
 *     responses:
 *       200:
 *         description: Liste des utilisateurs PostgreSQL
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Utilisateurs PostgreSQL récupérés
 *                 provider:
 *                   type: string
 *                   example: postgres
 *                 data:
 *                   type: object
 *                   properties:
 *                     users:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           uid:
 *                             type: string
 *                             example: f47ac10b-58cc-4372-a567-0e02b2c3d479
 *                           email:
 *                             type: string
 *                             example: user@example.com
 *                           displayName:
 *                             type: string
 *                             example: John Doe
 *                           createdAt:
 *                             type: string
 *                             example: "2026-02-03T10:30:00Z"
 *                     count:
 *                       type: integer
 *                       example: 3
 *       500:
 *         description: Erreur PostgreSQL
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               message: PostgreSQL non disponible
 */
router.get('/postgres/users', authController.getPostgresUsers);

/**
 * @swagger
 * /api/auth/sync/firebase-to-postgres:
 *   get:
 *     summary: Synchroniser Firebase → PostgreSQL
 *     description: Copie tous les utilisateurs de Firebase vers PostgreSQL. Les utilisateurs déjà existants en local sont ignorés. Nécessite une connexion Internet.
 *     tags: [Synchronisation]
 *     responses:
 *       200:
 *         description: Synchronisation terminée
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Synchronisation Firebase → PostgreSQL terminée
 *                 data:
 *                   type: object
 *                   properties:
 *                     totalFirebase:
 *                       type: integer
 *                       description: Nombre total d'utilisateurs sur Firebase
 *                       example: 10
 *                     totalLocal:
 *                       type: integer
 *                       description: Nombre d'utilisateurs en local avant sync
 *                       example: 3
 *                     synced:
 *                       type: array
 *                       description: Utilisateurs synchronisés avec succès
 *                       items:
 *                         type: object
 *                         properties:
 *                           email:
 *                             type: string
 *                           displayName:
 *                             type: string
 *                           firebaseUid:
 *                             type: string
 *                     skipped:
 *                       type: array
 *                       description: Utilisateurs ignorés (déjà existants)
 *                       items:
 *                         type: object
 *                         properties:
 *                           email:
 *                             type: string
 *                           reason:
 *                             type: string
 *                     errors:
 *                       type: array
 *                       description: Erreurs rencontrées
 *                       items:
 *                         type: object
 *                         properties:
 *                           email:
 *                             type: string
 *                           error:
 *                             type: string
 *       500:
 *         description: Erreur de synchronisation
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               noInternet:
 *                 summary: Pas de connexion Internet
 *                 value:
 *                   success: false
 *                   message: Connexion Internet requise pour la synchronisation
 *               postgresError:
 *                 summary: PostgreSQL non disponible
 *                 value:
 *                   success: false
 *                   message: PostgreSQL non disponible
 */
router.get('/sync/firebase-to-postgres', authController.syncFirebaseToPostgres);

/**
 * @swagger
 * /api/auth/sync/postgres-to-firebase:
 *   get:
 *     summary: Synchroniser PostgreSQL → Firebase
 *     description: Copie tous les utilisateurs de PostgreSQL vers Firebase. Les utilisateurs déjà existants sur Firebase sont ignorés. Nécessite une connexion Internet.
 *     tags: [Synchronisation]
 *     responses:
 *       200:
 *         description: Synchronisation terminée
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Synchronisation PostgreSQL → Firebase terminée
 *                 data:
 *                   type: object
 *                   properties:
 *                     totalLocal:
 *                       type: integer
 *                       description: Nombre total d'utilisateurs en local
 *                       example: 5
 *                     totalFirebase:
 *                       type: integer
 *                       description: Nombre d'utilisateurs sur Firebase avant sync
 *                       example: 10
 *                     synced:
 *                       type: array
 *                       description: Utilisateurs synchronisés avec succès
 *                       items:
 *                         type: object
 *                         properties:
 *                           email:
 *                             type: string
 *                           displayName:
 *                             type: string
 *                           localUid:
 *                             type: string
 *                     skipped:
 *                       type: array
 *                       description: Utilisateurs ignorés (déjà existants)
 *                       items:
 *                         type: object
 *                         properties:
 *                           email:
 *                             type: string
 *                           reason:
 *                             type: string
 *                     errors:
 *                       type: array
 *                       description: Erreurs rencontrées
 *                       items:
 *                         type: object
 *                         properties:
 *                           email:
 *                             type: string
 *                           error:
 *                             type: string
 *       500:
 *         description: Erreur de synchronisation
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               noInternet:
 *                 summary: Pas de connexion Internet
 *                 value:
 *                   success: false
 *                   message: Connexion Internet requise pour la synchronisation
 *               postgresError:
 *                 summary: PostgreSQL non disponible
 *                 value:
 *                   success: false
 *                   message: PostgreSQL non disponible
 */
router.get('/sync/postgres-to-firebase', authController.syncPostgresToFirebase);

/**
 * @swagger
 * /api/auth/postgres/tables:
 *   get:
 *     summary: Afficher les tables PostgreSQL
 *     description: Récupère la liste de toutes les tables PostgreSQL avec leurs colonnes, types et contraintes. Affiche également les informations dans les logs du serveur.
 *     tags: [Système]
 *     responses:
 *       200:
 *         description: Liste des tables récupérée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "1 table(s) trouvée(s)"
 *                 data:
 *                   type: object
 *                   properties:
 *                     database:
 *                       type: string
 *                       example: PostgreSQL
 *                     totalTables:
 *                       type: integer
 *                       example: 1
 *                     tables:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           name:
 *                             type: string
 *                             example: users
 *                           description:
 *                             type: string
 *                             example: "Table des utilisateurs"
 *                           rowCount:
 *                             type: integer
 *                             example: 15
 *                           columns:
 *                             type: array
 *                             items:
 *                               type: object
 *                               properties:
 *                                 name:
 *                                   type: string
 *                                   example: id
 *                                 type:
 *                                   type: string
 *                                   example: integer
 *                                 nullable:
 *                                   type: boolean
 *                                   example: false
 *                                 default:
 *                                   type: string
 *                                   example: "nextval('users_id_seq'::regclass)"
 *                                 description:
 *                                   type: string
 *                                   nullable: true
 *                                   example: "Identifiant unique"
 *                                 constraints:
 *                                   type: array
 *                                   items:
 *                                     type: string
 *                                   example: ["PRIMARY KEY"]
 *       500:
 *         description: Erreur serveur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               message: "Connection refused"
 */
router.get('/postgres/tables', authController.getPostgresTables);

// ==================== CONFIGURATION SESSION ====================

/**
 * @swagger
 * /api/auth/config/session:
 *   get:
 *     summary: Récupérer la configuration de session
 *     description: Retourne tous les paramètres de configuration de session (durée de vie, durée de blocage, tentatives max)
 *     tags: [Configuration Session]
 *     responses:
 *       200:
 *         description: Configuration de session actuelle
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Configuration de session actuelle
 *                 data:
 *                   type: object
 *                   properties:
 *                     sessionDurationHours:
 *                       type: integer
 *                       description: Durée de vie du token JWT en heures
 *                       example: 24
 *                     sessionDurationFormatted:
 *                       type: string
 *                       description: Durée formatée en texte lisible
 *                       example: "24 heure(s)"
 *                     blockDurationMinutes:
 *                       type: integer
 *                       description: Durée de blocage après échecs en minutes
 *                       example: 30
 *                     blockDurationFormatted:
 *                       type: string
 *                       description: Durée de blocage formatée
 *                       example: "30 minute(s)"
 *                     maxLoginAttempts:
 *                       type: integer
 *                       description: Nombre maximum de tentatives avant blocage
 *                       example: 3
 *       500:
 *         description: Erreur serveur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/config/session', authController.getSessionConfig);

/**
 * @swagger
 * /api/auth/config/session/duration:
 *   put:
 *     summary: Définir la durée de vie de session
 *     description: |
 *       Configure la durée de validité des tokens JWT (session).
 *       
 *       **Valeurs recommandées :**
 *       - `1` heure : Sessions très courtes (haute sécurité)
 *       - `8` heures : Une journée de travail
 *       - `24` heures : Standard (par défaut)
 *       - `168` heures : Une semaine
 *       - `720` heures : Un mois (maximum)
 *     tags: [Configuration Session]
 *     parameters:
 *       - in: query
 *         name: hours
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 720
 *         description: Durée de vie de la session en heures (1-720)
 *         examples:
 *           uneHeure:
 *             summary: 1 heure (haute sécurité)
 *             value: 1
 *           journee:
 *             summary: 8 heures (journée de travail)
 *             value: 8
 *           standard:
 *             summary: 24 heures (par défaut)
 *             value: 24
 *           semaine:
 *             summary: 168 heures (1 semaine)
 *             value: 168
 *           mois:
 *             summary: 720 heures (30 jours max)
 *             value: 720
 *     responses:
 *       200:
 *         description: Durée de session mise à jour
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Durée de session mise à jour: 24 heure(s)"
 *                 data:
 *                   type: object
 *                   properties:
 *                     sessionDurationHours:
 *                       type: integer
 *                       example: 24
 *                     formatted:
 *                       type: string
 *                       example: "24 heure(s)"
 *       400:
 *         description: Paramètre invalide
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalide:
 *                 summary: Valeur non numérique
 *                 value:
 *                   success: false
 *                   message: "Durée invalide. Doit être un nombre entier (heures)."
 *               horsLimites:
 *                 summary: Valeur hors limites
 *                 value:
 *                   success: false
 *                   message: "La durée doit être entre 1 heure et 720 heures (30 jours)"
 *       500:
 *         description: Erreur serveur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.put('/config/session/duration', authController.setSessionDuration);

/**
 * @swagger
 * /api/auth/config/session/block-duration:
 *   put:
 *     summary: Définir la durée de blocage
 *     description: |
 *       Configure la durée de blocage du compte après trop de tentatives de connexion échouées.
 *       
 *       **Valeurs recommandées :**
 *       - `5` minutes : Blocage court
 *       - `15` minutes : Modéré
 *       - `30` minutes : Standard (par défaut)
 *       - `60` minutes : 1 heure
 *       - `1440` minutes : 24 heures (maximum)
 *     tags: [Configuration Session]
 *     parameters:
 *       - in: query
 *         name: minutes
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 1440
 *         description: Durée de blocage en minutes (1-1440)
 *         examples:
 *           court:
 *             summary: 5 minutes (court)
 *             value: 5
 *           modere:
 *             summary: 15 minutes (modéré)
 *             value: 15
 *           standard:
 *             summary: 30 minutes (par défaut)
 *             value: 30
 *           long:
 *             summary: 60 minutes (1 heure)
 *             value: 60
 *           maximum:
 *             summary: 1440 minutes (24 heures max)
 *             value: 1440
 *     responses:
 *       200:
 *         description: Durée de blocage mise à jour
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Durée de blocage mise à jour: 30 minute(s)"
 *                 data:
 *                   type: object
 *                   properties:
 *                     blockDurationMinutes:
 *                       type: integer
 *                       example: 30
 *                     formatted:
 *                       type: string
 *                       example: "30 minute(s)"
 *       400:
 *         description: Paramètre invalide
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalide:
 *                 summary: Valeur non numérique
 *                 value:
 *                   success: false
 *                   message: "Durée invalide. Doit être un nombre entier (minutes)."
 *               horsLimites:
 *                 summary: Valeur hors limites
 *                 value:
 *                   success: false
 *                   message: "La durée doit être entre 1 minute et 1440 minutes (24 heures)"
 *       500:
 *         description: Erreur serveur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.put('/config/session/block-duration', authController.setBlockDuration);

module.exports = router;
