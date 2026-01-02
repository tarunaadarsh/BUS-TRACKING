const fs = require('fs');
const path = require('path');

const appDir = path.join(__dirname, '../app');
const folders = [
    { old: '(auth)', new: 'auth' },
    { old: '(admin)', new: 'admin' },
    { old: '(driver)', new: 'driver' },
    { old: '(student)', new: 'student' }
];

folders.forEach(folder => {
    const oldPath = path.join(appDir, folder.old);
    const newPath = path.join(appDir, folder.new);

    if (fs.existsSync(oldPath)) {
        try {
            fs.renameSync(oldPath, newPath);
            console.log(`Renamed ${folder.old} to ${folder.new}`);
        } catch (error) {
            console.error(`Failed to rename ${folder.old}:`, error.message);
        }
    } else {
        console.log(`${folder.old} not found, maybe already renamed.`);
    }
});
