const { Directus } = require('@directus/sdk');

// Configuration
const DIRECTUS_URL = 'http://localhost:8055';
const ADMIN_EMAIL = 'admin@example.com';
const ADMIN_PASSWORD = 'password'; 
const PUBLIC_ROLE_NAME = 'Public';

async function grantPublicPermissions() {
    const directus = new Directus(DIRECTUS_URL);

    try {
        console.log('Authenticating as Admin...');
        await directus.auth.login({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
        console.log('Success.');

        // 1. Get Public Role ID
        console.log('Fetching Public Role ID...');
        const roles = await directus.roles.readByQuery({ filter: { name: { _eq: PUBLIC_ROLE_NAME } } });
        
        let publicRoleId = null;
        if (roles.data && roles.data.length > 0) {
             console.log('Public role found (mapped to NULL in permissions): ' + JSON.stringify(roles.data[0]));    
             publicRoleId = null;
        } else {
             console.log('Assuming Public role is NULL');
             publicRoleId = null;
        }

        const collections = ['tags', 'meme_comments', 'memes_likes', 'memes', 'notifications'];   

        for (const collection of collections) {
            console.log('Setting permissions for ' + collection + '...');

            // Check existing permission
            const existing = await directus.permissions.readByQuery({
                filter: {
                    role: { _null: true },
                    collection: { _eq: collection },
                    action: { _eq: 'read' }
                }
            });

            if (existing.data && existing.data.length > 0) {
               console.log('- Read permission already exists for ' + collection);
            } else {
               await directus.permissions.createOne({
                   role: null,
                   collection: collection,
                   action: 'read',
                   fields: ['*'],
                   permissions: {}
               });
               console.log('+ Read permission GRANTED for ' + collection);
            }
        }

        console.log('--- Permissions Update Complete ---');

    } catch (error) {
        console.error('Error:', error);
    }
}

grantPublicPermissions();
