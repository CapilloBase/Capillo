import 'dotenv/config';
import { app } from './app';
import { migrate } from './db/migrate';
import { pool } from './db';

const port = Number(process.env.PORT ?? 3001);

await migrate();

app.listen(port, () => {
  console.log(`Capillo API listening on port ${port}`);
});

process.on('SIGTERM', async () => {
  await pool.end();
  process.exit(0);
});
