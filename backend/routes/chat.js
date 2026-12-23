const router = require('express').Router();

const mongoose = require('mongoose');

const {
  randomUUID,
  createHmac,
  createHash
} = require('node:crypto');

const { z } = require('zod');

const graph = require('../ai/graph');


const DAY = 86400000;

const secret = process.env.CHAT_SECRET;


const hash = value =>

  createHmac('sha256', secret)
    .update(value)
    .digest('hex');


// Invalidate old conversation context
// when approved knowledge changes.

const knowledgeHash = createHash('sha256')

  .update(

    JSON.stringify([

      require('../ai/resume.json'),

      require('../ai/documents.json')

    ])

  )

  .digest('hex');


let ready;

let limits;

let memory;

let stats;


// ====================================
// DATABASE INITIALIZATION
// ====================================

router.use(async (req, res, next) => {

  res.set(
    'Cache-Control',
    'no-store, no-transform'
  );


  if (

    mongoose.connection.readyState !== 1 ||

    !secret ||

    secret.length < 32

  ) {

    return res.status(503).json({

      error: 'Check MongoDB and CHAT_SECRET.'

    });

  }


  try {

    if (!ready) {

      [limits, memory, stats] = [

        'chat_limits',

        'chat_memory',

        'chat_stats'

      ].map(name =>

        mongoose.connection.db.collection(name)

      );


      ready = Promise.all(

        [limits, memory, stats].map(collection =>

          collection.createIndex(

            {
              expiresAt: 1
            },

            {
              expireAfterSeconds: 0
            }

          )

        )

      );

    }


    await ready;

    next();

  } catch {

    ready = null;

    res.status(503).json({

      error: 'Chat storage unavailable.'

    });

  }

});


// ====================================
// PERSISTENT RATE LIMITS
// ====================================

async function under(
  key,
  max,
  period
) {

  const bucket = Math.floor(
    Date.now() / period
  );


  const row = await limits.findOneAndUpdate(

    {

      _id: hash(
        key +
        '|' +
        period +
        '|' +
        bucket
      )

    },

    {

      $inc: {
        used: 1
      },

      $setOnInsert: {

        expiresAt: new Date(
          (bucket + 2) * period
        )

      }

    },

    {

      upsert: true,

      returnDocument: 'after',

      includeResultMetadata: false

    }

  );


  return row.used <= max;

}


// ====================================
// USAGE ANALYTICS
// ====================================

function count(
  kind,
  lang,
  intent,
  ms
) {

  const inc = {

    requests: 1,

    latencyMs: ms,

    ['outcomes.' + kind]: 1

  };


  if (lang) {
    inc['languages.' + lang] = 1;
  }


  if (intent) {
    inc['intents.' + intent] = 1;
  }


  stats.updateOne(

    {

      _id: new Date()
        .toISOString()
        .slice(0, 10)

    },

    {

      $inc: inc,

      $setOnInsert: {

        expiresAt: new Date(
          Date.now() + 90 * DAY
        )

      }

    },

    {
      upsert: true
    }

  ).catch(() =>

    console.warn('Chat stats unavailable')

  );

}


// ====================================
// INPUT VALIDATION
// ====================================

const body = z.object({

  message: z.string()
    .trim()
    .min(1)
    .max(6000),

  mode: z.enum([
    'chat',
    'job'
  ]).default('chat'),

  locale: z.enum([
    'auto',
    'en',
    'hi',
    'hg'
  ]).default('auto'),

  sessionId: z.string()
    .uuid()
    .nullish(),

  remember: z.boolean()
    .default(false)

}).refine(value =>

  value.mode === 'job' ||

  value.message.length <= 700

);


// ====================================
// FORGET CONVERSATION MEMORY
// ====================================

router.post('/forget', async (req, res) => {

  const id = z.string()
    .uuid()
    .safeParse(req.body?.sessionId);


  if (!id.success) {

    return res.sendStatus(400);

  }


  await memory.deleteOne({

    _id: hash(id.data)

  });


  res.sendStatus(204);

});


// ====================================
// MAIN CHAT ENDPOINT
// ====================================

router.post('/', async (req, res) => {

  const parsed = body.safeParse(req.body);


  if (!parsed.success) {

    return res.status(400).json({

      error: 'Invalid message or session.'

    });

  }


  const {

    message,

    mode,

    locale,

    sessionId,

    remember

  } = parsed.data;


  const id = sessionId || randomUUID();

  const start = Date.now();


  const stream = req.get('accept')
    ?.includes('application/x-ndjson');


  const emit = object => {

    if (stream && !res.destroyed) {

      res.write(
        JSON.stringify(object) + '\n'
      );

    }

  };


  try {

    // ====================================
    // ENFORCE VISITOR LIMITS
    // ====================================

    if (

      !await under('ip:' + req.ip, 40, 60000) ||

      !await under('ip:' + req.ip, 150, DAY) ||

      !await under(id, 5, 60000) ||

      !await under(id, 30, DAY)

    ) {

      count(
        'limited',
        null,
        null,
        Date.now() - start
      );


      return res.status(429).json({

        error:
          'Chat limit reached. Please try again later.'

      });

    }


    // ====================================
    // LOAD CONVERSATION MEMORY
    // ====================================

    const _id = hash(id);


    const old = await memory.findOne({

      _id,

      version: knowledgeHash,

      expiresAt: {
        $gt: new Date()
      }

    });


    let history = old?.history || [];


    // ====================================
    // INITIALIZE STREAM
    // ====================================

    if (stream) {

      res.set({

        'Content-Type':
          'application/x-ndjson; charset=utf-8',

        'X-Accel-Buffering': 'no'

      });


      emit({

        sessionId: id,

        status: 'Reading your question…'

      });

    }


    // ====================================
    // RUN LANGGRAPH
    // ====================================

    const input = {

      q: message,

      mode,

      locale,

      history,

      previous: old?.language

    };


    const updates = await graph.stream(

      input,

      {
        streamMode: 'updates'
      }

    );


    const current = {};


    for await (const step of updates) {

      if (res.destroyed) {
        return;
      }


      for (
        const [name, change]
        of Object.entries(step)
      ) {

        Object.assign(current, change);


        const status = {

          route: 'Looking up evidence…',

          retrieve: 'Writing…',

          generate: 'Checking facts…'

        }[name];


        if (!change.result && status) {

          emit({
            status
          });

        }

      }

    }


    const {

      result,

      lang,

      intent

    } = current;


    // ====================================
    // SAVE PROJECT CONTEXT
    // ====================================

    if (
      result.project &&
      intent !== 'job'
    ) {

      history = [

        result.project,

        ...history.filter(
          item => item !== result.project
        )

      ].slice(0, 6);

    }


    await memory.updateOne(

      {
        _id
      },

      {

        $set: {

          version: knowledgeHash,

          history,

          language: lang,

          expiresAt: new Date(

            Date.now() +

            (
              remember
                ? 30 * DAY
                : 1800000
            )

          )

        }

      },

      {
        upsert: true
      }

    );


    // ====================================
    // RECORD ANALYTICS
    // ====================================

    count(

      result.kind,

      lang,

      intent,

      Date.now() - start

    );


    if (process.env.AI_DEBUG === 'true') {

      console.log(

        '[chat]',

        intent,

        lang,

        result.kind

      );

    }


    const meta = {

      sessionId: id,

      sources: result.links || [],

      kind: result.kind,

      lang

    };


    // Traditional JSON response for testing

    if (!stream) {

      return res.json({

        ...meta,

        reply: result.reply

      });

    }


    // ====================================
    // STREAM VERIFIED ANSWER
    // ====================================

    for (

      const text of

      result.reply.match(
        /[\s\S]{1,24}/gu
      ) || []

    ) {

      emit({
        text
      });

    }


    emit({

      ...meta,

      done: true

    });


    res.end();

  } catch {

    count(

      'error',

      null,

      null,

      Date.now() - start

    );


    const error =
      'Chat temporarily unavailable.';


    if (!res.headersSent) {

      return res.status(503).json({
        error
      });

    }


    emit({
      error
    });

    res.end();

  }

});


module.exports = router;