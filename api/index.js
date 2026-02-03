// index.js
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./src/config/swagger');
const authRoutes = require('./src/routes/auth.routes');
const roadWorksRoutes = require('./src/routes/roadworks.routes');
const authService = require('./src/auth/auth.service'); // là où se trouve selectProvider

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Documentation API avec Swagger
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'API Travaux Routiers Antananarivo',
}));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/roadworks', roadWorksRoutes);

// Affichage des endpoints
function showRoutes(router, prefix = '') {
  router.stack
    .filter(r => r.route)
    .forEach(r => {
      const method = Object.keys(r.route.methods)[0].toUpperCase();
      const path = prefix + r.route.path;
      console.log(`📌 ${method} ${path}`);
    });
}
showRoutes(authRoutes, '/api/auth');

// Vérification du provider au démarrage
(async () => {
  const provider = await authService.selectProvider();
  console.log(`✅ Provider utilisé: ${provider}`);
})();

// Route de test
app.get('/', (req, res) => {
  res.json({
    message: 'API Suivi Travaux Routiers - Antananarivo',
    version: '1.0.0',
    description: 'Application de suivi des travaux routiers pour visiteurs et managers',
    documentation: `http://localhost:${PORT}/api-docs`,
    endpoints: {
      auth: '/api/auth',
      roadworks: '/api/roadworks'
    }
  });
});

// Gestion des erreurs 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route non trouvée'
  });
});

// Démarrage du serveur
app.listen(PORT, () => {
  console.log(`🚀 Serveur démarré sur le port ${PORT}`);
  console.log(`📍 http://localhost:${PORT}`);
  console.log(`📚 Documentation API: http://localhost:${PORT}/api-docs`);
});
