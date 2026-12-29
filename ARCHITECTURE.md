# SpageIT AI — System Architecture

The public demo is a Dockerized Node.js service deployed on Railway. All records are synthetic. The optional Python/LangGraph integration is retained in the repository but is disabled in the public deployment and has not been validated with live provider credentials.

## Architecture diagram

```mermaid
flowchart TD
  U[Analyst / Browser] --> UI[Responsive web dashboard]
  UI -->|REST / JSON| API[Node.js HTTP server and API routes]
  API --> V[Input validation and session management]
  V --> R[Deterministic risk scoring engine]
  V --> S[Scenario generator]
  S --> R
  R --> D[(Synthetic records and isolated in-memory sessions)]
  D --> API
  API -->|Scores, evidence, cases and events| UI
  UI --> H[Human review: clear or escalate]
  H --> API
  V -. Optional local mode .-> P[Python bridge / LangGraph]
  P -. Optional credentials .-> L[OpenRouter / Langfuse]
  P -. Supplemental flags .-> R
  G[GitHub repository] --> B[Docker build and automated tests]
  B --> T[Railway HTTPS service]
  T --> API
  classDef core fill:#143c57,stroke:#38bdf8,color:#fff
  classDef optional fill:#4c376c,stroke:#c4b5fd,color:#fff
  class UI,API,V,R,S,D,H core
  class P,L optional
```

## Components

- **Frontend:** dashboard, transaction queue, alerts, scenario lab, network graph, reporting.
- **Backend:** REST endpoints, validated scenario input, six-feature risk scoring, isolated ephemeral demo sessions.
- **Optional engine:** Python bridge and original Dataset 3 LangGraph tools. External services are not called by the hosted demo.
- **Deployment:** Docker image runs nine automated tests during build; Railway serves the HTTPS application.

Risk signals are decision support, not confirmed fraud verdicts. The prototype stores no real financial data and does not execute payments.

## Attribution

The Python engine is derived from the MIT-licensed upstream [AI-Agents-Reply-Hackathon](https://github.com/RenatoMignone/AI-Agents-Reply-Hackathon). The original authors and license are preserved in [README.md](README.md) and [LICENSE](LICENSE).
