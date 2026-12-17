import app from './app.js';
import { config } from './config.js';

app.listen(config.port, () => {
  console.log(`Lendly server listening on port ${config.port}`);
});
