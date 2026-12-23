const fs = require('node:fs');

const { PDFParse } = require('pdf-parse');

async function extract() {
  const pdf = new PDFParse({
    data: fs.readFileSync(process.argv[2])
  });

  try {
    const { text } = await pdf.getText();

    fs.writeFileSync(
      'private-draft.txt',
      text,
      {
        flag: 'wx'
      }
    );

    console.log('PDF information extracted successfully');

  } finally {
    await pdf.destroy();
  }
}

extract().catch(e => {
  console.error(e.message);
  process.exitCode = 1;
});