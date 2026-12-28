import app from './index.js';
app.listen(process.env.PORT || 3000, () => console.log('API on', process.env.PORT || 3000));
