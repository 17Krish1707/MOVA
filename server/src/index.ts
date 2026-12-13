import 'dotenv/config';
import app from './app';
import mongoose from 'mongoose';
import { connectDB } from './config/db';
import { ensureSafeUniqueTrackingCodeIndex } from './config/dbSafety';
import { seedInitialDeliveriesIfEmpty } from './controllers/delivery.controller';
import { Driver } from './models/driver.model';
import { Vehicle } from './models/vehicle.model';
import { Route } from './models/route.model';
import { User } from './models/user.model';

const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {
    const isProduction = process.env.NODE_ENV === 'production';
    const isConnected = await connectDB();

    if (isConnected) {
      // 1. Audit database safety & verify/create unique index on trackingCode
      const { indexCreated } = await ensureSafeUniqueTrackingCodeIndex();
      if (!indexCreated) {
        console.error('[MOVA Server] ❌ FATAL: Database safety check failed or unique index could not be created.');
        console.error('[MOVA Server] Server startup aborted to prevent unindexed duplicate writes in MongoDB.');
        process.exit(1);
      }

      // 2. Ensure Driver, Vehicle, Route, and User collection indexes are created/verified
      await Driver.createIndexes();
      await Vehicle.createIndexes();
      await Route.createIndexes();
      await User.createIndexes();

      // 3. Seed generic initial deliveries only when not connected to the isolated mova_demo database
      if (mongoose.connection.name !== 'mova_demo') {
        await seedInitialDeliveriesIfEmpty();
      }
    } else {
      if (isProduction) {
        console.error('[MOVA Server] ❌ FATAL: In-memory fallback is strictly disabled in production.');
        console.error('[MOVA Server] Server cannot start without an active, verified MongoDB connection.');
        process.exit(1);
      }
      console.log('[MOVA Server] Running with in-memory persistence for local development. To connect to MongoDB, set MONGODB_URI in server/.env');
    }

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`[MOVA Server] API is running on http://0.0.0.0:${PORT}`);
      console.log(
        `[MOVA Server] Health check endpoint: http://localhost:${PORT}/api/health`
      );
    });
  } catch (error) {
    console.error('[MOVA Server] Server startup failed:', error);
    process.exit(1);
  }
};

startServer();
