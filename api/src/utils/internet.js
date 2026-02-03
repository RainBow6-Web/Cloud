// src/utils/internet.js
const dns = require('dns');

const checkInternetConnection = () => {
  return new Promise((resolve) => {
    dns.lookup('google.com', (err) => {
      if (err && err.code === 'ENOTFOUND') {
        resolve(false);
      } else {
        resolve(true);
      }
    });
  });
};

module.exports = { checkInternetConnection };