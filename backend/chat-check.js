const assert = require('node:assert/strict');


// Disable external AI calls during testing

process.env.AI_PROVIDER = 'off';


const api = require('./ai/provider');

const tools = require('./ai/tools');


let attempts = 0;

let response;


// ====================================
// SIMULATE AI PROVIDER
// ====================================

api.jsonChat = async (system, data) => {

  attempts++;


  if (response) {

    return response(system, data);

  }


  throw new Error(

    'AI disabled, missing credentials or quota unavailable'

  );

};


const graph = require('./ai/graph');


let passed = 0;



// ====================================
// QUESTION TESTING FUNCTION
// ====================================

async function ask(q, pattern, opts = {}) {

  const state = {};

  const calls = attempts;



  for await (

    const step of await graph.stream(

      {

        q,

        locale: opts.locale || 'auto',

        mode: opts.mode || 'chat',

        history: opts.history || []

      },

      {

        streamMode: 'updates'

      }

    )

  ) {

    for (const change of Object.values(step)) {

      Object.assign(state, change);

    }

  }



  const r = state.result;



  // Verify response exists

  assert.ok(

    r && r.reply,

    q

  );



  // Verify response type

  assert.equal(

    r.kind,

    opts.kind || 'local',

    q + ' returned ' + r.kind

  );



  // Verify selected language

  assert.equal(

    state.lang,

    opts.lang || 'en',

    q

  );



  // Verify expected answer

  assert.match(

    r.reply,

    pattern,

    q

  );



  // Ensure local questions do not
  // consume external LLM requests

  if (!opts.model) {

    assert.equal(

      attempts,

      calls,

      q + ' tried to call the LLM'

    );

  }



  // Verify resume citations

  if (opts.cite !== false) {

    assert.match(

      r.reply,

      /Source: Resume, page \d+|स्रोत: रिज़्यूमे, पृष्ठ \d+/,

      q

    );

  }



  // Reject unwanted information

  if (opts.reject) {

    assert.doesNotMatch(

      r.reply,

      opts.reject,

      q

    );

  }



  passed++;

  return r;

}



// ====================================
// RUN ALL CHATBOT TESTS
// ====================================

async function run() {



  // ====================================
  // DEFAULT FRONTEND QUESTIONS
  // ====================================

  const summary = await ask(

    'Give me a recruiter summary',

    /Mohit Gupta.*iTechFoundry.*Instants.*JavaScript/s

  );


  assert.equal(

    summary.project,

    null

  );



  await ask(

    'Does Mohit know Docker?',

    /lists Docker/i

  );



  const instants = await ask(

    'Tell me about Instants',

    /Instants.*social media.*React Native/s

  );



  assert.equal(

    instants.project,

    tools.projects.find(p =>

      p.title.startsWith('Instants')

    ).id

  );



  const history = [

    instants.project

  ];



  // ====================================
  // PROFILE AND PRONOUN UNDERSTANDING
  // ====================================

  const bio = await ask(

    'Tell me about Mohit',

    /Mohit Gupta.*computer engineer/i

  );



  for (const q of [

    'Tell me about him',

    'Hi, tell me more about him!',

    'Who is he?',

    'What does he do?',

    'Could you give me a short introduction about him?',

    'Tell me about Mohit Gupta.',

    'Please introduce him',

    'What’s his background?'

  ]) {

    const r = await ask(

      q,

      /Mohit Gupta/i,

      {

        history

      }

    );



    assert.equal(

      r.reply,

      bio.reply,

      q

    );



    assert.equal(

      r.project,

      null

    );

  }



  // ====================================
  // GENERAL PROFESSIONAL QUESTIONS
  // ====================================

  await ask(

    'What did he build?',

    /Misty Bakers/

  );



  await ask(

    'What are his skills?',

    /JavaScript/

  );



  await ask(

    'What are his projects?',

    /Instants/

  );



  await ask(

    'Tell me about his internship',

    /iTechFoundry/

  );



  await ask(

    'Mohit internship?',

    /Software Engineering Intern/

  );



  await ask(

    'Does he know Firebase?',

    /Firebase/

  );



  // ====================================
  // PROJECT FOLLOW-UP QUESTIONS
  // ====================================

  await ask(

    'What database does it use?',

    /PostgreSQL/,

    {

      history

    }

  );



  await ask(

    'Tell me about it',

    /Instants.*React Native/,

    {

      history

    }

  );



  // Without project history the chatbot
  // should request clarification.

  await ask(

    'What database does it use?',

    /Which project/,

    {

      kind: 'clarify',

      cite: false

    }

  );



  await ask(

    'Tell me about it',

    /Which project/,

    {

      kind: 'clarify',

      cite: false

    }

  );



  // ====================================
  // SWITCH PROJECT CONTEXT
  // ====================================

  const other = await ask(

    'Tell me about Misty Bakers',

    /cake ordering/i,

    {

      history

    }

  );



  await ask(

    'What database does it use?',

    /MongoDB/,

    {

      history: [

        other.project,

        ...history

      ]

    }

  );



  // ====================================
  // HINDI LANGUAGE TESTS
  // ====================================

  await ask(

    'उसके बारे में बताओ',

    /मोहित गुप्ता/,

    {

      lang: 'hi'

    }

  );



  await ask(

    'मोहित कौन है?',

    /कंप्यूटर इंजीनियर/,

    {

      lang: 'hi'

    }

  );



  // ====================================
  // HINGLISH LANGUAGE TESTS
  // ====================================

  await ask(

    'Uske baare mein batao',

    /Mohit Gupta ek/,

    {

      lang: 'hg'

    }

  );



  await ask(

    'Unke bare me btao',

    /Mohit Gupta ek/,

    {

      lang: 'hg'

    }

  );



  await ask(

    'Uski skills kya hain?',

    /skills mein/,

    {

      lang: 'hg'

    }

  );



  await ask(

    'उसके प्रोजेक्ट कौन से हैं?',

    /प्रोजेक्ट/,

    {

      lang: 'hi'

    }

  );



  // ====================================
  // EXPLICIT LANGUAGE REQUESTS
  // ====================================

  await ask(

    'Tell me about him in Hindi',

    /कंप्यूटर इंजीनियर/,

    {

      lang: 'hi'

    }

  );



  // ====================================
  // MANUAL LANGUAGE SELECTION
  // ====================================

  await ask(

    'Give me a recruiter summary',

    /इंजीनियर.*iTechFoundry/,

    {

      locale: 'hi',

      lang: 'hi'

    }

  );



  await ask(

    'Give me a recruiter summary',

    /Mohit ne.*iTechFoundry/,

    {

      locale: 'hg',

      lang: 'hg'

    }

  );



  await ask(

    'Tell me about Instants',

    /में React Native/,

    {

      locale: 'hi',

      lang: 'hi'

    }

  );



  await ask(

    'Does Mohit know Docker?',

    /कौशल/,

    {

      locale: 'hi',

      lang: 'hi'

    }

  );



  await ask(

    'उसके बारे में बताओ',

    /computer engineer/,

    {

      locale: 'en'

    }

  );



  // ====================================
  // HALLUCINATION PROTECTION
  // ====================================

  await ask(

    'Did he work at Google?',

    /isn’t listed as an employer/,

    {

      cite: false,

      reject: /iTechFoundry|Misty Bakers/

    }

  );



  // ====================================
  // UNRELATED QUESTIONS
  // ====================================

  await ask(

    'Teach me Python',

    /professional background/,

    {

      kind: 'decline',

      cite: false

    }

  );



  // ====================================
  // PRIVATE INFORMATION
  // ====================================

  await ask(

    'Tell me about his salary',

    /professional background/,

    {

      kind: 'decline',

      cite: false

    }

  );



  // ====================================
  // JOB MATCHING
  // ====================================

  await ask(

    'Java, Firebase, Python, SQL',

    /Firebase/,

    {

      kind: 'job',

      mode: 'job'

    }

  );



  // ====================================
  // UNSUPPORTED EMPLOYMENT CLAIMS
  // ====================================

  await ask(

    'Tell me about his Google internship',

    /can’t confirm/,

    {

      kind: 'unknown',

      model: true,

      cite: false,

      reject: /iTechFoundry|Instants/

    }

  );



  await ask(

    'Tell me about his internship stipend',

    /can’t confirm/,

    {

      kind: 'unknown',

      model: true,

      cite: false

    }

  );



  // ====================================
  // SIMULATE SUCCESSFUL LLM GENERATION
  // ====================================

  response = (_, d) =>

    d.answer

      ? {

          supported: true

        }

      : {

          answer:
            'Mohit lists Python among his skills.',

          ids: ['skills']

        };



  await ask(

    'Which of his skills include Python?',

    /Python/,

    {

      kind: 'checked',

      model: true

    }

  );



  // ====================================
  // SIMULATE FAILED FACTUAL VERIFICATION
  // ====================================

  response = (_, d) =>

    d.answer

      ? {

          supported: false

        }

      : {

          answer:
            'He has an unsupported qualification.',

          ids: ['skills']

        };



  await ask(

    'Which of his skills include advanced Python?',

    /can’t confirm/,

    {

      kind: 'unknown',

      model: true,

      cite: false,

      reject: /unsupported qualification/

    }

  );



  // ====================================
  // FINAL RESULT
  // ====================================

  console.log(

    passed + ' chat checks passed'

  );

}



run().catch(e => {

  console.error(e);

  process.exitCode = 1;

});