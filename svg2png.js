const sharp = require('sharp');
const fs = require('fs');

const svgContent = fs.readFileSync('nailong.svg', 'utf8');

sharp(Buffer.from(svgContent))
  .png()
  .toFile('nailong.png')
  .then(info => {
    console.log('✅ PNG 生成成功！', info);
    console.log('文件: E:\\firstcc\\nailong.png');
  })
  .catch(err => {
    console.error('转换失败:', err.message);
  });
