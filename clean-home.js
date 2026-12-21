import fs from 'fs';
const path = 'components/HomeScreen.tsx';
let lines = fs.readFileSync(path, 'utf8').split('\n');

const finalLines = lines.filter(line => !line.includes('setOpenApp(\'snapchat\')')).map(line => {
    if (line.includes('Snapchat & Socials')) return line.replace('Snapchat & Socials', 'Social Platforms');
    return line;
});

fs.writeFileSync(path, finalLines.join('\n'));
console.log('Cleaned up HomeScreen.tsx');
