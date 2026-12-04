# UniSync Architecture Diagram

UniSync uses a classic three-part web architecture: the browser never connects directly to MySQL.

```mermaid
flowchart LR
  Browser["Browser (HTML, CSS, Vanilla JS)"]
  API["Node.js + Express API\n(Helmet, CORS, CSRF, Rate Limit,\nValidators, JWT Auth, Controllers)"]
  DB["MySQL 8 Database\n(16 Relational Tables,\nParameterized Queries)"]

  Browser -->|"HTTPS / HTTP JSON + httpOnly Cookie\n+ X-Requested-With header"| API
  API -->|"JSON Response\n{ success, data / message }"| Browser
  API -->|"mysql2 Pool\nPrepared Statements (?)"| DB
  DB -->|"Rows / Transaction Result"| API
```

