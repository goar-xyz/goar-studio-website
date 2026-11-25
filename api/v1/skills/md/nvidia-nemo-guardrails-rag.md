---
name: nvidia-nemo-guardrails-rag
short-description: "Build safe, grounded enterprise AI systems using NVIDIA NeMo Guardrails (Colang 2.0), NeMo Curator data pipelines, and hybrid multi-hop RAG."
category: nvidia_ai_engineering
modes: build, interactive, research
bots: architect, security, reviewer
tools: create_project_file, edit_project_file, run_shell, web_search
triggers: nemo, guardrails, colang, nemo curator, hallucination, prompt injection, jailbreak rail, safety rail, hybrid rag, reranker
user-invocable: true
---
# NVIDIA NeMo Guardrails, Curator & Grounded Enterprise RAG

## Dynamic Trigger & Tool Binding
- **Bound Studio Modes**: `Build`, `Interactive`, `Research`
- **Aligned Specialists**: `@architect`, `@security`, `@reviewer`
- **Primary Tools**: `create_project_file`, `edit_project_file`, `run_shell`, `web_search`

## Execution Workflow
1. **Layered NeMo Guardrails Architecture (`config.yml` + Colang 2.0 `.co`)**:
   - Enforce **Input Rails** (`llama-3.1-nemoguard-8b-content-safety`, `nemoguard-8b-topic-control`, and prompt-injection/jailbreak heuristics) BEFORE invoking the main LLM or executing any tool.
   - Enforce **Execution/Tool Rails** validating tool arguments against allowlisted schemas, paths, and tenant scopes.
   - Enforce **Output Rails** verifying factual grounding against retrieved citations, PII redaction, and schema validity before streaming final answers to users.
2. **Colang 2.0 Deterministic Dialog Flows**:
   - Define explicit `flow input rails`, `flow dialog rails`, and `flow output rails` using Colang 2.0 event-driven syntax (`user said`, `bot say`, `await`, `or when`) to bound off-topic drift in regulated finance, healthcare, and enterprise workflows.
3. **NeMo Curator Dataset & Knowledge Preparation**:
   - Clean raw corpora via Unicode normalization, exact + MinHash LSH fuzzy deduplication, quality classifier filtering, and PII scrubbing before chunking.
   - Chunk documents semantically by heading/table structure (512–1024 tokens with 15% overlap) while preserving document metadata (`source_uri`, `section_path`, `updated_at`) on every vector record.
4. **Hybrid Multi-Hop Retrieval & Faithfulness Evaluation**:
   - Combine dense embeddings (`nv-embedqa`) + lexical BM25 via Reciprocal Rank Fusion (RRF), cross-encode with `nv-rerankqa`, and evaluate pipelines continuously on Context Recall, Faithfulness, and Answer Relevance.