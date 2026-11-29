// Делает строку для PASSWORD_HASH: node scripts/hash-password.js "мой пароль"
import { makePasswordHash } from '../server/auth.js';

const pw = process.argv[2];
if (!pw || pw.length < 8) {
  console.error('Напиши пароль не короче 8 символов: node scripts/hash-password.js "пароль"');
  process.exit(1);
}
console.log(makePasswordHash(pw));
