# Contributing to Receipts

Thanks for helping personal agents become trustworthy.

## Ground rules
1. **A claim is not a result.** Anything that marks a task "done" must go through the auditor. PRs that let the worker grade itself won't be merged.
2. **Checkers stay deterministic.** The auditor and the zero-spend guard are plain code, not LLM calls.
3. **Secrets never reach a model or a trace.** Use the `login` vault intent; never put credentials in prompts or span metadata.
4. **Real numbers only.** Benchmarks and README numbers must come from real runs (`scripts/e2e.sh`).

## Dev setup
```bash
./setup.sh && $EDITOR .env && ./run.sh
cd frontend && pnpm dev         # hot-reload dashboard on :5173
```

## Good first contributions
- New dark patterns in `backend/portal.py` (add label synonyms + a seeded variant + a test)
- New merchant connectors (Notte Functions compiled from verified traces)
- Auditor checks for new task types (refunds, plan downgrades, data-deletion requests)
- Dashboard accessibility and reduced-motion polish

Open an issue first for anything large. Be kind; see the [Code of Conduct](CODE_OF_CONDUCT.md).
