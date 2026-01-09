/**
 * Script pour corriger les permissions des collections memes_likes et meme_comments
 * Exécuter avec: node fix_likes_comments_permissions.cjs
 */

const http = require('http');
const readline = require('readline');

const DIRECTUS_URL = 'http://localhost:8055';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function ask(question) {
  return new Promise(resolve => rl.question(question, resolve));
}

async function makeRequest(method, path, data = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, DIRECTUS_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const parsed = body ? JSON.parse(body) : {};
          if (res.statusCode >= 400) {
            reject({ status: res.statusCode, error: parsed });
          } else {
            resolve(parsed);
          }
        } catch (e) {
          resolve({ raw: body });
        }
      });
    });

    req.on('error', reject);
    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function login() {
  console.log('🔐 Connexion admin Directus...');
  const email = await ask('Email admin: ');
  const password = await ask('Mot de passe: ');
  
  try {
    const response = await makeRequest('POST', '/auth/login', {
      email: email,
      password: password
    });
    console.log('✅ Connecté');
    return response.data.access_token;
  } catch (error) {
    console.error('❌ Erreur connexion:', error);
    throw error;
  }
}

async function getPublicRoleId(token) {
  console.log('🔍 Recherche du rôle public...');
  const response = await makeRequest('GET', '/roles?filter[name][_eq]=Public', null, token);
  
  if (response.data && response.data.length > 0) {
    console.log('✅ Rôle public trouvé:', response.data[0].id);
    return response.data[0].id;
  }
  
  // Chercher par un autre critère
  const allRoles = await makeRequest('GET', '/roles', null, token);
  const publicRole = allRoles.data.find(r => r.name === 'Public' || r.admin_access === false);
  
  if (publicRole) {
    console.log('✅ Rôle public trouvé:', publicRole.id);
    return publicRole.id;
  }
  
  throw new Error('Rôle public non trouvé');
}

async function getExistingPermissions(token, roleId, collection) {
  try {
    const response = await makeRequest('GET', `/permissions?filter[role][_eq]=${roleId}&filter[collection][_eq]=${collection}`, null, token);
    return response.data || [];
  } catch (e) {
    return [];
  }
}

async function setPermission(token, roleId, collection, action, fields = '*') {
  const existing = await getExistingPermissions(token, roleId, collection);
  const existingForAction = existing.find(p => p.action === action);
  
  const permissionData = {
    role: roleId,
    collection: collection,
    action: action,
    fields: fields === '*' ? ['*'] : fields,
    permissions: {},
    validation: {}
  };

  if (existingForAction) {
    console.log(`   📝 Mise à jour permission ${action} pour ${collection}`);
    await makeRequest('PATCH', `/permissions/${existingForAction.id}`, permissionData, token);
  } else {
    console.log(`   ➕ Création permission ${action} pour ${collection}`);
    await makeRequest('POST', '/permissions', permissionData, token);
  }
}

async function fixPermissions() {
  try {
    const token = await login();
    const publicRoleId = await getPublicRoleId(token);

    console.log('\n📋 Configuration des permissions pour memes_likes...');
    await setPermission(token, publicRoleId, 'memes_likes', 'read');
    await setPermission(token, publicRoleId, 'memes_likes', 'create');
    await setPermission(token, publicRoleId, 'memes_likes', 'delete');

    console.log('\n📋 Configuration des permissions pour meme_comments...');
    await setPermission(token, publicRoleId, 'meme_comments', 'read');
    await setPermission(token, publicRoleId, 'meme_comments', 'create');

    console.log('\n✅ Permissions configurées avec succès !');
    console.log('\n💡 Note: Les utilisateurs peuvent maintenant:');
    console.log('   - Lire les likes et commentaires');
    console.log('   - Créer des likes et commentaires');
    console.log('   - Supprimer leurs propres likes');

  } catch (error) {
    console.error('\n❌ Erreur:', error);
    process.exit(1);
  } finally {
    rl.close();
  }
}

fixPermissions();
