const admin = require('firebase-admin');
const serviceAccount = require('./src/auth/serviceAccountKey.json'); // Remonte bien deux niveaux

try {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
  console.log('✅ Firebase Admin connecté !');
} catch (err) {
  console.error('❌ Impossible de se connecter :', err.message);
}
