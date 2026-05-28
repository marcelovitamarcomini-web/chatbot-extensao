const fs = require('fs');
const path = require('path');

const requiredFiles = [
  'manifest.json',
  'src/content/defaults.js',
  'src/content/content.js',
  'src/options/options.html',
  'src/options/options.js',
  'src/options/options.css',
  'src/popup/popup.html',
  'src/popup/popup.js',
  'src/popup/popup.css',
  'docs/USO.md'
];

for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(process.cwd(), file))) {
    throw new Error(`Arquivo obrigatório não encontrado: ${file}`);
  }
}

const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
if (manifest.manifest_version !== 3) throw new Error('manifest_version deve ser 3.');
if (!manifest.permissions.includes('storage')) throw new Error('Permissão storage é obrigatória.');
if (!manifest.content_scripts?.[0]?.js?.includes('src/content/content.js')) {
  throw new Error('Content script principal não registrado.');
}

const defaults = fs.readFileSync('src/content/defaults.js', 'utf8');
for (const label of ['Orçamento', 'Cadastro', 'Financeiro', 'Falar com atendente']) {
  if (!defaults.includes(label)) throw new Error(`Opção ausente: ${label}`);
}

console.log('Validação concluída com sucesso.');
