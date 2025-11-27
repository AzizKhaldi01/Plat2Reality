const fs = require('fs');
const https = require('https');
const path = require('path');

const models = [
    {
        name: 'chair.glb',
        url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/SheenChair/glTF-Binary/SheenChair.glb'
    },
    {
        name: 'table.glb',
        url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/SheenChair/glTF-Binary/SheenChair.glb' // Placeholder
    },
    {
        name: 'bed.glb',
        url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/SheenChair/glTF-Binary/SheenChair.glb' // Placeholder
    }
];

const downloadFile = (url, dest) => {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest);
        https.get(url, (response) => {
            response.pipe(file);
            file.on('finish', () => {
                file.close(resolve);
            });
        }).on('error', (err) => {
            fs.unlink(dest, () => reject(err));
        });
    });
};

async function main() {
    const targetDir = path.join(__dirname, '../public/models');
    if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
    }

    console.log('Downloading assets...');
    for (const model of models) {
        const dest = path.join(targetDir, model.name);
        console.log(`Downloading ${model.name}...`);
        try {
            await downloadFile(model.url, dest);
            console.log(`✓ ${model.name} downloaded.`);
        } catch (err) {
            console.error(`✗ Failed to download ${model.name}:`, err);
        }
    }
    console.log('Done.');
}

main();
