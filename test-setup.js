const fs = require('fs');
const path = require('path');

console.log(' Verifying Multi-Agent Dashboard System Setup...\n');

const checks = [
  {
    name: 'Agent directory',
    path: './agent',
    type: 'dir'
  },
  {
    name: 'Agent package.json',
    path: './agent/package.json',
    type: 'file'
  },
  {
    name: 'Agent index.js',
    path: './agent/index.js',
    type: 'file'
  },
  {
    name: 'Agent .env',
    path: './agent/.env',
    type: 'file'
  },
  {
    name: 'Agent node_modules',
    path: './agent/node_modules',
    type: 'dir'
  },
  {
    name: 'Dashboard directory',
    path: './dashboard',
    type: 'dir'
  },
  {
    name: 'Dashboard package.json',
    path: './dashboard/package.json',
    type: 'file'
  },
  {
    name: 'Dashboard server.js',
    path: './dashboard/server.js',
    type: 'file'
  },
  {
    name: 'Dashboard .env',
    path: './dashboard/.env',
    type: 'file'
  },
  {
    name: 'Dashboard node_modules',
    path: './dashboard/node_modules',
    type: 'dir'
  },
  {
    name: 'Dashboard public/index.html',
    path: './dashboard/public/index.html',
    type: 'file'
  },
  {
    name: 'Dashboard public/styles.css',
    path: './dashboard/public/styles.css',
    type: 'file'
  },
  {
    name: 'Dashboard public/app.js',
    path: './dashboard/public/app.js',
    type: 'file'
  }
];

let allPassed = true;

checks.forEach(check => {
  const fullPath = path.join(__dirname, check.path);
  const exists = fs.existsSync(fullPath);

  if (exists) {
    const stats = fs.statSync(fullPath);
    const isCorrectType = check.type === 'dir' ? stats.isDirectory() : stats.isFile();

    if (isCorrectType) {
      console.log(`✓ ${check.name}`);
    } else {
      console.log(`✗ ${check.name} (wrong type)`);
      allPassed = false;
    }
  } else {
    console.log(`✗ ${check.name} (not found)`);
    allPassed = false;
  }
});

console.log('\n' + '='.repeat(50));

if (allPassed) {
  console.log(' All checks passed! System is ready to run.\n');
  console.log('Next steps:');
  console.log('1. Terminal 1: cd dashboard && npm start');
  console.log('2. Terminal 2: cd agent && npm start');
  console.log('3. Open browser: http://localhost:3000');
  console.log('4. Login with: admin / admin123\n');
} else {
  console.log(' Some checks failed. Please review the setup.\n');
  process.exit(1);
}
