import { mkdir, writeFile, access } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
const directory = join(process.cwd(), '.local');
const file = join(directory, 'library-admin-key');
await mkdir(directory, { recursive: true, mode: 0o700 });
try { await access(file); console.log('Existing development operator key preserved in .local/library-admin-key.'); }
catch { await writeFile(file, randomBytes(32).toString('base64url'), { mode: 0o600, flag: 'wx' }); console.log('Development operator key created in .local/library-admin-key. Open it locally to sign in at /library/manage.'); }
console.log('For production, configure ADMIN_API_SECRET securely and a persistent LIBRARY_DATA_DIR. Never commit the key.');
