const fs = require('node:fs');
const { createHash } = require('node:crypto');
const { z } = require('zod');

const dir = 'private-documents/extra';

const draft = dir + '/review.json';

const file = 'ai/documents.json';

const hash = data =>
  createHash('sha256')
    .update(JSON.stringify(data))
    .digest('hex')
    .slice(0, 16);


// Validate approved knowledge records

const schema = z.array(
  z.object({
    id: z.string().regex(/^pdf-[a-f0-9]{16}$/),

    title: z.string()
      .trim()
      .min(1)
      .max(120),

    page: z.number()
      .int()
      .positive(),

    text: z.string()
      .trim()
      .min(1)
      .max(1200)

  }).strict()
).max(500);


async function main() {

  const [, , action, code] = process.argv;


  // ====================================
  // USAGE ANALYTICS
  // ====================================

  if (action === 'stats') {

    require('dotenv').config({
      quiet: true
    });

    const db = require('mongoose');

    try {

      await db.connect(process.env.MONGO_URI);

      const result = await db.connection.db
        .collection('chat_stats')
        .find()
        .sort({ _id: -1 })
        .limit(14)
        .toArray();

      console.dir(result, {
        depth: null
      });

    } finally {

      await db.disconnect();

    }

    return;
  }


  fs.mkdirSync(dir, {
    recursive: true
  });


  // ====================================
  // CREATE OR EDIT KNOWLEDGE DRAFT
  // ====================================

  if (action === 'draft' || action === 'edit') {

    const rows = action === 'edit'
      ? require('./ai/documents.json')
      : [];


    if (action === 'draft') {

      const { PDFParse } = require('pdf-parse');

      const files = fs.readdirSync(dir)
        .filter(name => /\.pdf$/i.test(name))
        .sort();


      for (const name of files) {

        const data = fs.readFileSync(
          dir + '/' + name
        );

        const pdf = new PDFParse({
          data
        });

        try {

          const { pages } = await pdf.getText();

          for (const { num, text } of pages) {

            let line = text
                .replace(/\s+/g, ' ')
                .trim();


                // ====================================
                // AUTOMATIC OCR FALLBACK
                // ====================================

                if (!line) {

                const override =
                    dir + '/' + name + '.page-' + num + '.txt';


                // Use manually reviewed text if available

                if (fs.existsSync(override)) {

                    console.log(
                    'Using manual transcription:',
                    override
                    );

                    line = fs.readFileSync(
                    override,
                    'utf8'
                    ).trim();

                } else {

                    console.log(
                    'Running OCR on',
                    name,
                    'page',
                    num
                    );


                    // Convert PDF page into an image

                    const shot = await pdf.getScreenshot({

                    partial: [num],

                    scale: 3,

                    imageBuffer: true,

                    imageDataUrl: false

                    });


                    // Locate Tesseract OCR

                    const exe =
                    'C:\\Program Files\\Tesseract-OCR\\tesseract.exe';


                    const { execFileSync } =
                    require('node:child_process');


                    // Extract text from the image

                    line = execFileSync(

                    fs.existsSync(exe)
                        ? exe
                        : 'tesseract',

                    [
                        'stdin',
                        'stdout',
                        '-l',
                        'eng'
                    ],

                    {

                        input: Buffer.from(
                        shot.pages[0].data
                        ),

                        encoding: 'utf8',

                        timeout: 60000,

                        windowsHide: true

                    }

                    );

                }


                // Clean extracted text

                line = line
                    .replace(/\s+/g, ' ')
                    .trim();


                if (!line) {

                    throw Error(

                    'Please transcribe this page into ' +
                    override

                    );

                }


                console.log(
                    'Extracted',
                    line.length,
                    'characters'
                );

            }


            // 900-character chunks
            // 100-character overlap

            for (
              let i = 0;
              i < line.length;
              i += 800
            ) {

              const part = line.slice(i, i + 900);

              rows.push({

                id: 'pdf-' + hash([
                  name,
                  num,
                  i,
                  part
                ]),

                title: name.slice(0, -4),

                page: num,

                text: part

              });

              if (i + 900 >= line.length) {
                break;
              }

            }

          }

        } finally {

          await pdf.destroy();

        }

      }


      if (!rows.length) {
        throw Error('No extra PDFs found');
      }

    }


    fs.writeFileSync(
      draft,
      JSON.stringify(
        schema.parse(rows),
        null,
        2
      ),
      {
        flag: 'wx'
      }
    );


    return console.log(
      'Review',
      draft,
      rows.length,
      'chunks'
    );

  }


  // ====================================
  // CHECK AND APPROVE KNOWLEDGE
  // ====================================

  if (!['check', 'approve'].includes(action)) {

    throw Error(
      'Use draft, edit, check, approve or stats'
    );

  }


  const rows = schema.parse(
    JSON.parse(
      fs.readFileSync(draft, 'utf8')
        .replace(/^\uFEFF/, '')
    )
  );


  if (
    new Set(rows.map(r => r.id)).size !== rows.length
  ) {
    throw Error('Duplicate IDs');
  }


  if (action === 'check') {

    return console.log(
      'node admin.js approve ' + hash(rows)
    );

  }


  if (code !== hash(rows)) {

    throw Error(
      'Review changed. Check again.'
    );

  }


  // Backup previous knowledge

  fs.copyFileSync(
    file,
    dir + '/backup-' + Date.now() + '.json'
  );


  // Save approved knowledge

  fs.writeFileSync(
    file + '.tmp',
    JSON.stringify(rows, null, 2)
  );

  fs.renameSync(
    file + '.tmp',
    file
  );


  // Archive completed draft

  fs.renameSync(
    draft,
    dir + '/approved-' + Date.now() + '.json'
  );


  console.log(
    'Approved',
    rows.length,
    'extra records. Restart the server.'
  );

}


main().catch(error => {

  console.error(error.message);

  process.exitCode = 1;

});