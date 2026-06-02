import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const deployDir = path.join(__dirname, 'deploy_to_hosting');

console.log('🚀 Starting deployment build for cPanel...\n');

try {
  // ১. Vite Build করা
  console.log('📦 Building React Frontend...');
  execSync('npx vite build', { stdio: 'inherit' });

  // ২. পুরনো deploy ফোল্ডার ডিলিট করে নতুন তৈরি করা
  console.log('\n🧹 Preparing deploy folder...');
  if (fs.existsSync(deployDir)) {
    fs.rmSync(deployDir, { recursive: true, force: true });
  }
  fs.mkdirSync(deployDir);

  // ৩. Frontend (dist) ফাইল কপি করা
  console.log('📂 Copying Frontend files...');
  fs.cpSync(path.join(__dirname, 'dist'), deployDir, { recursive: true });

  // ৪. Backend ফাইল কপি করা
  console.log('⚙️ Copying Backend PHP files...');
  fs.cpSync(path.join(__dirname, 'backend'), path.join(deployDir, 'backend'), { recursive: true });

  // ৫. VPS/CyberPanel এর জন্য রাউটার (index.php) তৈরি করা
  console.log('🔧 Creating index.php router for Nginx/LiteSpeed compatibility...');
  const indexPhpContent = `<?php
$request = $_SERVER['REQUEST_URI'];
if (strpos($request, '/backend/') === 0) {
    $_SERVER['SCRIPT_NAME'] = '/backend/api/index.php';
    chdir(__DIR__ . '/backend/api');
    require_once 'index.php';
    exit;
}
$indexFile = __DIR__ . '/index.html';
if (file_exists($indexFile)) {
    header('Content-Type: text/html');
    readfile($indexFile);
    exit;
}
header("HTTP/1.0 404 Not Found");
echo "404 Not Found";
?>`;
  fs.writeFileSync(path.join(deployDir, 'index.php'), indexPhpContent);

  // ৬. পারমিশন ফিক্সার (fix_perms.php) তৈরি করা
  console.log('🛡️ Creating fix_perms.php script...');
  const fixPermsContent = `<?php
function fix_perms($dir) {
    $iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir));
    $count = 0;
    foreach ($iterator as $item) {
        if ($item->isDir()) {
            @chmod($item->getPathname(), 0755);
        } else {
            @chmod($item->getPathname(), 0644);
        }
        $count++;
    }
    return $count;
}
echo "Fixed permissions for " . fix_perms(__DIR__) . " items.";
?>`;
  fs.writeFileSync(path.join(deployDir, 'fix_perms.php'), fixPermsContent);

  console.log('\n✅ ===========================================');
  console.log('🎉 BUILD SUCCESSFUL! 🎉');
  console.log('=============================================');
  console.log('আপনার cPanel এ আপলোড করার জন্য ফোল্ডার রেডি!');
  console.log(`ফোল্ডার লোকেশন: ${deployDir}`);
  console.log('\nএই "deploy_to_hosting" ফোল্ডারের *ভেতরের* সব ফাইল এবং ফোল্ডার জিপ (zip) করে আপনার cPanel এর public_html এ আপলোড করুন।');
  console.log('=============================================\n');

} catch (error) {
  console.error('❌ Error during build:', error);
  process.exit(1);
}
