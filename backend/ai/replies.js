const t = require('./tools');

const docs = require('./resume.json')
  .concat(t.extra);


// ====================================
// LANGUAGE DETECTION
// ====================================

const hindi = /[\u0900-\u097f]/;

const roman =
  /\b(mein|mujhe|usko|kaam|hota|kahan|hoon|hun|kya|kaun|kon|kaise|hai|hain|batao|bataiye|aata|aati|usne|uski|uska|uske|isme|kiya|banaye|banaya|karta|karti|jaanta|jaanti|konsa|kaunsa|nahi|haan|mohit (?:ko|ne|ka|ke|ki))\b/i;


function language(q, locale) {

  // Respect manually selected language

  if (['en', 'hi', 'hg'].includes(locale)) {

    return locale;

  }


  // Explicit language requests

  if (/\bin hinglish\b/i.test(q)) {

    return 'hg';

  }

  if (/\bin hindi\b/i.test(q)) {

    return 'hi';

  }

  if (/\bin english\b/i.test(q)) {

    return 'en';

  }


  // Hindi written in Devanagari

  if (hindi.test(q)) {

    return 'hi';

  }


  // Roman Hindi / Hinglish

  if (roman.test(q)) {

    return 'hg';

  }


  // Default to English

  return 'en';

}


// ====================================
// VALIDATE LLM RESPONSE LANGUAGE
// ====================================

function fits(text, lang) {

  if (lang === 'hi') {

    const characters =
      text.match(/[\u0900-\u097f]/g) || [];

    return characters.length >= 5;

  }


  return (

    !hindi.test(text) &&

    roman.test(text) === (lang === 'hg')

  );

}


// ====================================
// DIRECT FACTUAL RESPONSES
// ====================================

function quick(message, lang) {

  const q = message

    .trim()

    .replace(/[?.!।]+$/u, '')

    .trim();


  const pick = (en, hi, hg) => (

    {
      en,
      hi,
      hg
    }[lang]

  );


  const result = (
    intent,
    text,
    rows = []
  ) => ({

    intent,

    text,

    rows

  });


  const unknown = () =>

    result(

      'unknown',

      pick(

        'I can’t confirm that from Mohit’s profile.',

        'मोहित की प्रोफ़ाइल से इसकी पुष्टि नहीं होती।',

        'Mohit ki profile se yeh confirm nahi hota.'

      )

    );



  // ====================================
  // COMPANY AND EMPLOYMENT QUESTIONS
  // ====================================

  const company =

    q.match(
      /^(?:did|has|does) (?:mohit(?: gupta)?|he) (?:ever )?(?:work|worked|intern|interned) (?:at|for|with|in) (.+)$/i
    )?.[1]

    ||

    q.match(
      /^(?:kya )?(?:mohit ne|usne) (.+?) (?:mein|me|ke liye) (?:kaam|kam|internship) ki(?:ya)?(?: hai| tha)?$/i
    )?.[1]

    ||

    q.match(
      /^(?:क्या )?(?:मोहित|उस) ने (.+?) (?:में|के लिए) (?:काम|इंटर्नशिप) (?:किया|की)(?: है| था)?$/u
    )?.[1];


  if (company) {

    const name = company === 'गूगल'
      ? 'Google'
      : company;


    if (

      !/^[\p{L}\p{M}\d& .'-]{2,50}$/u.test(name)

      ||

      /\b(and|or|aur)\b/i.test(name)

    ) {

      return unknown();

    }


    const job = t.byId('intern');


    const firm = job?.text.split(
      /\s+\d{2}\/\d{2}\/\d{4}/
    )[0];


    // Check confirmed employer

    if (

      firm &&

      [

        firm,

        firm.replace(/ Private Limited$/i, '')

      ].some(value =>

        value.toLowerCase() ===
        name.toLowerCase()

      )

    ) {

      return result(

        'intern',

        pick(

          'Yes, Mohit interned at ' +
          firm + '.',

          'हाँ, मोहित ने ' +
          firm +
          ' में इंटर्नशिप की है।',

          'Haan, Mohit ne ' +
          firm +
          ' mein internship ki hai.'

        ),

        [job]

      );

    }


    // A company mention alone does not prove employment

    if (

      [job, ...t.extra].some(document =>

        document &&

        (
          document.title +
          ' ' +
          document.text
        )

          .toLowerCase()

          .includes(name.toLowerCase())

      )

    ) {

      return unknown();

    }


    // No employer evidence found

    return result(

      'intern',

      pick(

        'No, ' +
        name +
        ' isn’t listed as an employer in Mohit’s profile.',

        'नहीं, मोहित की प्रोफ़ाइल में ' +
        name +
        ' में काम करने का ज़िक्र नहीं है।',

        'Nahi, Mohit ki profile mein ' +
        name +
        ' mein kaam karne ka zikr nahi hai.'

      )

    );

  }



  // ====================================
  // SKILL QUESTIONS
  // ====================================

  const skill =

    q.match(
      /^does (?:mohit(?: gupta)?|he) (?:know|use) (.+)$/i
    )?.[1]

    ||

    q.match(
      /^(?:kya )?(?:mohit ko|usko|use) (.+?) (?:aata|aati|ata|ati) hai$/i
    )?.[1]

    ||

    q.match(
      /^(?:क्या )?(?:मोहित को|उसे) (.+?) (?:आता|आती) है$/u
    )?.[1];


  if (skill) {

    const name = skill === 'डॉकर'
      ? 'Docker'
      : skill;


    if (

      !/^[\p{L}\p{M}\d .+#-]{1,40}$/u.test(name)

      ||

      /\b(and|or|aur)\b/i.test(name)

    ) {

      return unknown();

    }


    const canonical = t.tags(name)[0];

    const row = t.byId('skills');


    // Find the exact listed skill

    const listed = row?.text

      .split(/[:,]|\.\s/)

      .map(word =>

        word.trim().replace(/\.$/, '')

      )

      .find(word =>

        word.toLowerCase() ===
        name.toLowerCase()

      );


    if (listed) {

      return result(

        'skills',

        pick(

          'Yes, Mohit lists ' +
          listed +
          ' as a skill.',

          'हाँ, मोहित के कौशल में ' +
          listed +
          ' शामिल है।',

          'Haan, Mohit ki skills mein ' +
          listed +
          ' listed hai.'

        ),

        [row]

      );

    }


    // Check other approved documents

    if (

      docs.some(document =>

        (

          document.title +
          ' ' +
          document.text

        )

          .toLowerCase()

          .includes(name.toLowerCase())

        ||

        (

          canonical &&

          t.mentions(document, canonical)

        )

      )

    ) {

      return unknown();

    }


    // Skill not found

    return result(

      'skills',

      pick(

        'No, ' +
        name +
        ' isn’t listed in Mohit’s skills.',

        'नहीं, मोहित के कौशल में ' +
        name +
        ' का ज़िक्र नहीं है।',

        'Nahi, Mohit ki skills mein ' +
        name +
        ' listed nahi hai.'

      )

    );

  }



  // ====================================
  // PROJECT LIST QUESTIONS
  // ====================================

  if (

    /^(?:list (?:his |all )?projects|what projects has mohit built|which projects did mohit build|मोहित ने (?:कौन[- ]कौन से|कौन से|क्या) प्रोजेक्ट बनाए हैं|mohit ne (?:kaun kaun se|kaun se|kon se) projects? banaye hain?)$/i.test(q)

  ) {

    const names = t.projects

      .map(document =>

        document.title.split(/:| - /)[0]

      )

      .join(', ');


    if (!names) {

      return unknown();

    }


    return result(

      'projects',

      pick(

        'Mohit’s projects include ' +
        names +
        '.',

        'मोहित ने ये प्रोजेक्ट बनाए हैं — ' +
        names +
        '।',

        'Mohit ne ye projects banaye hain — ' +
        names +
        '.'

      ),

      t.projects

    );

  }

}


module.exports = {

  language,

  fits,

  quick

};