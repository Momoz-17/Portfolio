import fs from 'node:fs';

import {
  getDocument
} from 'pdfjs-dist/legacy/build/pdf.mjs';

// Read the private resume

const task = getDocument({
  data: new Uint8Array(
    fs.readFileSync('private-documents/resume.pdf')
  ),

  isEvalSupported: false
});

const pdf = await task.promise;

// Detect resume sections

const headings = {
  SUMMARY: 'bio',

  EXPERIENCE: 'intern',

  SKILLS: 'skills',

  PROJECTS: 'projects',

  EDUCATION: 'education',

  'ADDITIONAL INFORMATION': 'extra'
};

const chunks = [];

let section;

let current;

// Create a new knowledge chunk

function start(id, title, page) {
  current = {
    id,
    title,
    page,
    text: ''
  };

  chunks.push(current);
}

// Process PDF pages

for (let n = 1; n <= pdf.numPages; n++) {
  const page = await pdf.getPage(n);

  const { items } = await page.getTextContent();

  const rows = new Map();

  // Group text by its vertical position

  for (const item of items) {
    if (!item.str?.trim()) continue;

    const y = Math.round(item.transform[5]);

    if (!rows.has(y)) {
      rows.set(y, []);
    }

    rows.get(y).push(item);
  }

  // Read from top to bottom

  for (
    const y of [...rows.keys()].sort((a, b) => b - a)
  ) {
    let line = '';

    let end = -Infinity;

    // Read each line from left to right

    for (
      const t of rows.get(y).sort(
        (a, b) => a.transform[4] - b.transform[4]
      )
    ) {
      const x = t.transform[4];

      line +=
        (x - end > 1 ? ' ' : '') + t.str;

      end = x + t.width;
    }

    // Clean extracted information

    line = line
      .trim()
      .replace(/\s+/g, ' ')
      .replace(
        /(\d{2}\/\d{2})\/\/(\d{4})/g,
        '$1/$2'
      );

    // Identify main headings

    if (Object.hasOwn(headings, line)) {
      section = headings[line];

      current = null;

      if (section !== 'projects') {
        start(section, line, n);
      }

      continue;
    }

    // Ignore the personal contact header
    // before the SUMMARY section

    if (!section) continue;

    // Create separate project chunks

    if (
      section === 'projects' &&
      /\(\s*Link\s*\)/i.test(line)
    ) {
      const title = line
        .replace(/\(\s*(Live|Link)\s*\)/gi, '')
        .trim();

      start(
        'project-' + chunks.length,
        title,
        n
      );

      current.project = true;

      continue;
    }

    if (!current) {
      throw Error(
        'Check the project heading near ' +
        line.slice(0, 25)
      );
    }

    // Add text to the current chunk

    current.text +=
      (
        current.text &&
        !current.text.endsWith('-')
          ? ' '
          : ''
      ) + line;
  }
}

await task.destroy();

// Validate generated chunks

if (
  !chunks.length ||

  chunks.some(c => !c.text) ||

  new Set(
    chunks.map(c => c.id)
  ).size !== chunks.length
) {
  throw Error(
    'Check the PDF layout before publishing.'
  );
}

// Save extracted information for approval

fs.writeFileSync(
  'private-documents/review.json',

  JSON.stringify(chunks, null, 2)
);

console.log(
  'Review these records:',
  chunks.map(c => c.title)
);