import app from './app.js';
import { connectDB } from './config/db.js';
import { validateEnvironment } from './config/env.js';
validateEnvironment();
await connectDB();
app.listen(process.env.PORT || 5000, () => console.log('DeployDesk API running'));
