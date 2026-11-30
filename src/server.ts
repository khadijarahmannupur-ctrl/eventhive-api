import app from "./app";
import { env } from "./config/env";
import { initDB } from "./config/db";

const start = async () => {
  await initDB();
  app.listen(env.PORT, () => console.log(`Server running on port ${env.PORT}`));
};

start();