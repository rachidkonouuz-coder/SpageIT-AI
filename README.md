# SpageIT AI

AI-assisted fraud monitoring and transaction review for the AI Automation hackathon.

## Upstream

The engine is an unchanged copy of Dataset 3 from [AI-Agents-Reply-Hackathon](https://github.com/RenatoMignone/AI-Agents-Reply-Hackathon/tree/96580ddc03226609a5ad53474a7218cad692696c/02-challenge/01_Implementation/01_Implementation_Code/Dataset3_Implementation), commit `96580ddc03226609a5ad53474a7218cad692696c`.

Original authors: Andrea Botticella, Elia Innocenti, Renato Mignone and Simone Romano. The original MIT license is preserved in LICENSE. SpageIT AI adaptations will be documented separately.

## Setup on Windows

Use Python 3.10–3.13. From this folder:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Configure your own OpenRouter and Langfuse credentials in `.env`, never in source control. Only use synthetic or properly authorized transaction data. Do not use the former competition's Langfuse host or credentials.

The original engine is a CLI, not yet a web application. It expects a dataset directory containing `transactions.csv`, `users.json` and `locations.json`; `sms.json` and `mails.json` are optional. It produces flagged transaction IDs for human review, not confirmed fraud verdicts.

```powershell
.\.venv\Scripts\python.exe .\engine\main.py --dataset 'path-to-dataset' --model cheap
```

## Architecture planned

- Engine: existing Python/LangGraph tools and orchestrator.
- API: separate adapter for analysis sessions and explainable results.
- UI: responsive web dashboard with transaction timeline, case review and agent activity.
- Demo: original synthetic transaction scenarios and human-in-the-loop alerts.

The original challenge used calibrated output quotas and mutable module-global data. These are competition assumptions, not production validation; they must be replaced or isolated before using the engine in a concurrent app.

## Web dashboard (phase 3)

Start the local standalone demo using Node.js 24 or a recent Node.js version:

```powershell
node .\server.cjs
```

Open http://127.0.0.1:4173. The frontend is intentionally independent from the original Python CLI. Its records, charts, risk scores and agent events are synthetic simulation data. The demo includes search, risk/status filters, case details, analyst review status changes, CSV export, agent execution logs and responsive layouts. The review state is in-memory and resets when reloading.

## Phase 4 — Backend integration

The dashboard now calls a Node HTTP API for rule-based risk analysis and analyst review. The risk points are computed from six explicit synthetic transaction features; no LLM is involved in local mode. The historical activity chart remains illustrative.

Live mode is optional. The Python bridge reuses the original Dataset 3 LangGraph constructor and analysis tools while avoiding the competition-specific forced flag quotas. The live bridge sends only synthetic demo records to the configured services and is not tested until a complete Python environment and provider credentials are supplied.

1. Install Python 3.10–3.13 and run ` powershell -File setup.ps1 ` from SpageIT-AI.
2. Fill in the private `.env` with your own provider settings: OPENROUTER_API_KEY, LANGFUSE_PUBLIC_KEY, LANGFUSE_SECRET_KEY, LANGFUSE_HOST, SPAGEIT_MODEL (an available OpenRouter model ID). Set SPAGEIT_PYTHON only if using a different Python executable from the project virtual environment.
3. Restart the Node server. The LangGraph option becomes enabled only after the environment and dependencies are detected.
4. Explicitly select LangGraph mode and review its external-service confirmation. The LLM result supplements the rule scores and never establishes a fraud verdict.

Testing: `node --test tests/analysis.test.cjs`.

## Phase 5 — Investigation lab

- Explainability: deterministic point-by-point score breakdown for each transaction.
- Scenario lab: preview synthetic inputs in the backend, then add a generated record to the demo dataset and automatically update the queue.
- Network graph: focus on one synthetic account, explore linked transaction and counterparty nodes, and inspect cases by clicking a transaction node. The searchable case list is an accessible alternative.
- Scenario records remain in the server's memory until reset or restart. The demo is capped at 50 records, and the API validates all parameters. No real financial data or payment actions are supported.


## Public deployment on Railway

The Dockerfile packages the dependency-free Node demo, runs automated tests during the image build, and binds to Railway's assigned `PORT`. The `/health` endpoint reports readiness. Public mode intentionally disables external LLM calls to prevent visitors from using API credits.

In Railway, create a project from this GitHub repository, then generate a public domain in the service's networking settings. The configured Dockerfile is selected automatically. Use the Free plan only if its current limits fit the demo; paid plans are not required by the code.

Each browser has an isolated, ephemeral session (synthetic data only). Sessions expire after 30 minutes, with a maximum of 250 active sessions. Restarting the server clears all sessions. This is a competition prototype, not a production financial-risk system.

