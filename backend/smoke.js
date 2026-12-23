const assert = require('node:assert/strict');

process.env.AI_PROVIDER = 'off';

const graph = require('./ai/graph');

async function test() {
  const ask = async (q, last) =>
    (await graph.invoke({ q, last })).result;

  const job = await ask(
    'tell me about his internship'
  );

  assert.match(
    job.reply,
    /itechfoundry/i
  );

  assert.match(
    job.reply,
    /software engineering intern/i
  );

  assert.match(
    job.reply,
    /Source: Resume, page 1/
  );

  assert.doesNotMatch(
    job.reply,
    /compozent/i
  );

  assert.match(
    (await ask('does mohit know docker?')).reply,
    /Docker/
  );

  assert.match(
    (await ask('what is his cgpa?')).reply,
    /7\.94/
  );

  assert.match(
    (
      await ask('which projects use firebase?')
    ).reply,
    /Misty Bakers/
  );

  const app = await ask(
    'tell me about instants'
  );

  assert.match(
    (
      await ask(
        'what database does it use?',
        app.project
      )
    ).reply,
    /PostgreSQL/
  );

  assert.match(
    (await ask('teach me react')).reply,
    /I can help/
  );

  console.log('9 resume checks passed');
}

test().catch(e => {
  console.error(e);

  process.exitCode = 1;
});