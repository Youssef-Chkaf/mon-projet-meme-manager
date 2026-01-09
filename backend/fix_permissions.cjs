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

function request(method, path, data = null, token = null) {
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
          resolve({ status: res.statusCode, data: body ? JSON.parse(body) : null });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function main() {
  console.log('=== Correction des permissions Directus ===\n');
  
  const email = await ask('Email admin Directus: ');
  const password = await ask('Mot de passe admin: ');
  
  console.log('\n🔐 Connexion admin...');
  const loginRes = await request('POST', '/auth/login', {
    email: email,
    password: password
  });
  
  if (loginRes.status !== 200) {
    console.error('❌ Erreur de connexion:', loginRes.data);
    return;
  }
  
  const token = loginRes.data.data.access_token;
  console.log('✅ Connecté');

  // Récupérer le rôle public
  console.log('\n📋 Recherche du rôle public...');
  const rolesRes = await request('GET', '/roles?filter[name][_eq]=Public', null, token);
  
  let publicRoleId = null;
  if (rolesRes.data?.data?.length > 0) {
    publicRoleId = rolesRes.data.data[0].id;
  } else {
    // Chercher par ID null (rôle public par défaut)
    const allRolesRes = await request('GET', '/roles', null, token);
    const publicRole = allRolesRes.data?.data?.find(r => r.name === 'Public' || r.admin_access === false);
    if (publicRole) {
      publicRoleId = publicRole.id;
    }
  }
  
  console.log('Public Role ID:', publicRoleId || 'null (utilisateurs non authentifiés)');

  // Collections à configurer pour lecture publique
  const collections = [
    'memes',
    'tags', 
    'memes_tags',
    'memes_likes',
    'meme_comments',
    'directus_users',
    'directus_files'
  ];

  // Supprimer les anciennes permissions publiques
  console.log('\n🗑️ Nettoyage des anciennes permissions...');
  const existingPerms = await request('GET', '/permissions?filter[role][_null]=true&limit=-1', null, token);
  
  if (existingPerms.data?.data) {
    for (const perm of existingPerms.data.data) {
      if (collections.includes(perm.collection)) {
        await request('DELETE', `/permissions/${perm.id}`, null, token);
        console.log(`  Supprimé: ${perm.collection} (${perm.action})`);
      }
    }
  }

  // Créer les nouvelles permissions de lecture publique
  console.log('\n📝 Création des permissions de lecture publique...');
  
  const permissionsToCreate = [
    {
      role: null,
      collection: 'memes',
      action: 'read',
      fields: ['*'],
      permissions: { status: { _eq: 'published' } },
      validation: null
    },
    {
      role: null,
      collection: 'tags',
      action: 'read',
      fields: ['*'],
      permissions: {},
      validation: null
    },
    {
      role: null,
      collection: 'memes_tags',
      action: 'read',
      fields: ['*'],
      permissions: {},
      validation: null
    },
    {
      role: null,
      collection: 'memes_likes',
      action: 'read',
      fields: ['*'],
      permissions: {},
      validation: null
    },
    {
      role: null,
      collection: 'meme_comments',
      action: 'read',
      fields: ['*'],
      permissions: {},
      validation: null
    },
    {
      role: null,
      collection: 'directus_users',
      action: 'read',
      fields: ['id', 'first_name', 'last_name', 'avatar'],
      permissions: {},
      validation: null
    },
    {
      role: null,
      collection: 'directus_files',
      action: 'read',
      fields: ['*'],
      permissions: {},
      validation: null
    }
  ];

  for (const perm of permissionsToCreate) {
    const res = await request('POST', '/permissions', perm, token);
    if (res.status === 200 || res.status === 204) {
      console.log(`  ✅ ${perm.collection} - ${perm.action}`);
    } else {
      console.log(`  ❌ ${perm.collection} - ${perm.action}:`, res.data?.errors?.[0]?.message || res.status);
    }
  }

  console.log('\n✅ Permissions configurées !');
  console.log('\n🔄 Redémarre le frontend et réessaie.');
  rl.close();
}

main().catch(err => {
  console.error(err);
  rl.close();
});
