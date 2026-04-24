// =====================================================================
// SCRIPT: Generar hash bcrypt para contrasenas
// Uso: node scripts/generarHashPassword.js  (o)  npm run hash
// =====================================================================
// Este script pide una contrasena en consola y genera su hash bcrypt
// con costo 10. Uselo al crear el seed.sql o al registrar usuarios
// manualmente en la base de datos.
// =====================================================================

const bcrypt = require('bcryptjs');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question('Ingresa la contrasena a hashear: ', (password) => {
  if (!password || password.length < 6) {
    console.error('Error: la contrasena debe tener al menos 6 caracteres.');
    rl.close();
    process.exit(1);
  }

  const hash = bcrypt.hashSync(password, 10);
  console.log('\n================== HASH BCRYPT ==================');
  console.log(hash);
  console.log('=================================================');
  console.log('Pega este hash en la columna password_hash del seed.sql\n');
  rl.close();
});
