const { tool } = require('@langchain/core/tools');

const { z } = require('zod');

const search = require('./search');

const extra = require('./documents.json');

const docs = require('./resume.json')
  .concat(extra);

const projects = docs.filter(d => d.project);

const byId = id =>
  docs.find(d => d.id === id);

const unique = array =>
  [...new Set(array.filter(Boolean))];


// ====================================
// TECHNOLOGY DICTIONARY
// ====================================

const dict = (
  'React Native|React.js|React|' +
  'Node.js|NodeJS|Express.js|Express|' +
  'Next.js|JavaScript|TypeScript|' +
  'Python|Kotlin|Java|Rust|' +
  'MongoDB|MySQL|PostgreSQL|SQL|' +
  'Redux|REST APIs|Docker|Kubernetes|' +
  'AWS|Azure|GCP|Firebase|Supabase|' +
  'Render|Redis|GitHub|Git|Jest|' +
  'Playwright|Zod|Tailwind CSS|' +
  'Bootstrap|Expo|Mongoose|Cloudinary|' +
  'JWT|Angular|Vue|Django|FastAPI|' +
  'LangGraph|LangChain|MERN|GraphQL|' +
  'Kafka|Terraform|Linux|Spring Boot|' +
  'Swift|HTML|CSS'
).split('|');


const pattern = new RegExp(
  '\\b(' +
  dict.join('|').replaceAll('.', '\\.') +
  ')\\b',
  'gi'
);


function tags(text) {

  return unique(

    (text.match(pattern) || []).map(x => {

      const name = dict.find(
        d => d.toLowerCase() === x.toLowerCase()
      );

      return {

        'React.js': 'React',

        NodeJS: 'Node.js',

        'Express.js': 'Express'

      }[name] || name;

    })

  );

}


const mentions = (document, tag) =>
  tags(document.title + ' ' + document.text)
    .includes(tag);


// ====================================
// TOOL 1 - PROFILE RECORDS
// ====================================

const profile = tool(

  async ({ ids }) => {

    return unique(ids.map(byId));

  },

  {

    name: 'profile_records',

    description:
      'Fetch approved professional records by ID',

    schema: z.object({

      ids: z.array(z.string()).max(12)

    })

  }

);


// ====================================
// TOOL 2 - HYBRID DOCUMENT SEARCH
// ====================================

const lookup = tool(

  async ({ query }) => {

    return search(query);

  },

  {

    name: 'search_documents',

    description:
      'Search approved documents using keyword and vector retrieval',

    schema: z.object({

      query: z.string()
        .min(1)
        .max(1000)

    })

  }

);


// ====================================
// TOOL 3 - RECRUITER SUMMARY
// ====================================

const brief = tool(

  async ({ role }) => {

    const wanted = tags(role);

    const score = document =>
      wanted.filter(tag =>
        mentions(document, tag)
      ).length;


    const ranked = [...projects]
      .sort((a, b) => score(b) - score(a));


    return unique([

      byId('bio'),

      byId('intern'),

      ...ranked.slice(0, 3),

      byId('skills')

    ]);

  },

  {

    name: 'recruiter_brief',

    description:
      'Rank project evidence for a recruiter or job role',

    schema: z.object({

      role: z.string().max(700)

    })

  }

);


// ====================================
// TOOL 4 - JOB DESCRIPTION MATCHING
// ====================================

const match = tool(

  async ({ job }) => {

    const yes = [];

    const no = [];

    const evidence = [];


    for (const technology of tags(job)) {

      const document = docs.find(d =>
        mentions(d, technology)
      );


      if (document) {

        yes.push(technology);

        evidence.push(document);

      } else {

        no.push(technology);

      }

    }


    return {

      yes,

      no,

      evidence: unique(evidence)

    };

  },

  {

    name: 'job_match',

    description:
      'Compare technology mentions in job descriptions locally',

    schema: z.object({

      job: z.string()
        .min(1)
        .max(6000)

    })

  }

);


module.exports = {

  profile,

  lookup,

  brief,

  match,

  extra,

  projects,

  tags,

  mentions,

  unique,

  byId

};