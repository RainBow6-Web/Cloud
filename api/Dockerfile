# Utilise Node.js 18 en version alpine (légère)
FROM node:18-alpine

# Définir le dossier de travail dans le container
WORKDIR /app

# Copier package.json et package-lock.json pour installer les dépendances
COPY package*.json ./

# Installer toutes les dépendances (y compris dev si besoin)
RUN npm install --production --silent

# Copier le code source
COPY . .

# Variables d'environnement
ENV NODE_ENV=production
ENV PORT=3000

# Expose le port
EXPOSE 3000

# Lancer l'application
CMD ["node", "index.js"]
