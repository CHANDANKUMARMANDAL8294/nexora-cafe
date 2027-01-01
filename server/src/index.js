import { env, isGoogleSheetsConfigured, isWhatsAppConfigured } from './config/env.js';
import { connectDB, disconnectDB } from './db/connect.js';
import { createApp } from './app.js';
import { ensureSeedData } from './services/seed.js';
import { startSheetsRetryWorker, stopSheetsRetryWorker } from './services/googleSheets.js';

async function bootstrap() {
  try {
    await connectDB();
    await ensureSeedData();
    startSheetsRetryWorker();

    const app = createApp();
    const server = app.listen(env.PORT, () => {
      console.log('=====================================================');
      console.log(`  NEXORA CAFE API running on http://localhost:${env.PORT}`);
      console.log(`  Environment : ${env.NODE_ENV}`);
      console.log(`  Google Sheet: ${isGoogleSheetsConfigured() ? 'CONFIGURED' : 'NOT CONFIGURED (dev mode)'}`);
      console.log(`  WhatsApp API: ${isWhatsAppConfigured() ? 'CONFIGURED' : 'NOT CONFIGURED (dev mode)'}`);
      console.log('=====================================================');
    });

    const shutdown = async (signal) => {
      console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
      stopSheetsRetryWorker();
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[Server] Fatal startup error:', err.message);
    process.exit(1);
  }
}

bootstrap();
