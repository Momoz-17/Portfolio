process.env.AI_PROVIDER = 'off';

const app = require('express')();

app.use(
  require('cors')({
    origin: 'http://localhost:5173'
  })
);

app.use(require('express').json());

app.use(
  '/api/chat',
  require('./routes/chat')
);

app.listen(5000, '127.0.0.1', () => {
  console.log('Demo on port 5000');
});