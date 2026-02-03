const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Suivi Travaux Routiers - Antananarivo',
      version: '1.0.0',
      description: 'Application de suivi des travaux routiers à Antananarivo. Permet aux visiteurs de consulter les travaux sur une carte et aux managers de gérer les données (CRUD). Inclut un système d\'authentification avec basculement automatique Firebase/PostgreSQL.',
      contact: {
        name: 'Support API',
      },
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Serveur de développement',
      },
      {
        url: 'http://localhost:{port}',
        description: 'Serveur personnalisé',
        variables: {
          port: {
            default: '3000',
            description: 'Port du serveur',
          },
        },
      },
    ],
    tags: [
      {
        name: 'Travaux - Visiteur',
        description: 'Consultation des travaux routiers (lecture seule)',
      },
      {
        name: 'Travaux - Manager',
        description: 'Gestion complète des travaux routiers (CRUD)',
      },
      {
        name: 'Authentification',
        description: 'Inscription, connexion et gestion des utilisateurs',
      },
      {
        name: 'Configuration Session',
        description: 'Gestion de la durée de vie des sessions JWT et des paramètres de blocage',
      },
      {
        name: 'Sécurité',
        description: 'Gestion des tentatives de connexion et blocage des comptes',
      },
      {
        name: 'Synchronisation',
        description: 'Synchronisation Firebase/PostgreSQL',
      },
      {
        name: 'Système',
        description: 'Statut du système et tables PostgreSQL',
      },
    ],
    components: {
      schemas: {
        User: {
          type: 'object',
          properties: {
            uid: {
              type: 'string',
              description: 'Identifiant unique de l\'utilisateur',
              example: 'abc123xyz456',
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'Adresse email de l\'utilisateur',
              example: 'user@example.com',
            },
            displayName: {
              type: 'string',
              description: 'Nom d\'affichage de l\'utilisateur',
              example: 'John Doe',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Date de création du compte',
            },
          },
        },
        SuccessResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true,
            },
            message: {
              type: 'string',
              example: 'Opération réussie',
            },
            provider: {
              type: 'string',
              enum: ['firebase', 'postgres'],
              description: 'Provider utilisé pour l\'opération',
            },
            data: {
              type: 'object',
              description: 'Données de réponse',
            },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false,
            },
            message: {
              type: 'string',
              example: 'Erreur lors de l\'opération',
            },
          },
        },
      },
    },
  },
  apis: ['./src/routes/*.js'], // Chemin vers les fichiers contenant les annotations
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
