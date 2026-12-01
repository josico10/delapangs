import http from "node:http";
import { dbConfig } from "./config/db.mjs";
import { routeRequest } from "./routes/api.mjs";
import { ensureSchema } from "./seed.mjs";

const port = Number(process.env.PORT || 3001);
const server = http.createServer(routeRequest);

ensureSchema()
  .then(() => {
    server.listen(port, () => {
      console.log(
        `Backend MVC Lapanganku berjalan di http://localhost:${port} (MySQL: ${dbConfig.database}@${dbConfig.host}:${dbConfig.port})`
      );
    });
  })
  .catch((err) => {
    console.error("Gagal inisialisasi database:", err);
    process.exit(1);
  });
