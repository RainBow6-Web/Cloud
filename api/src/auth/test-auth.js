const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

(async () => {
  try {
    const user = await admin.auth().createUser({
      email: 'test-email-check@example.com',
      password: 'Test1234!'
    });
    console.log('✅ Utilisateur créé :', user.uid);
  } catch (err) {
    console.error('❌ Erreur Auth :', err.message);
  }
})();
