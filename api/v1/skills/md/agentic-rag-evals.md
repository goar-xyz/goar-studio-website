---
name: agentic-rag-evals
description: Design hybrid BM25 + vector retrieval pipelines with reranking, citation grounding, and automated faithfulness evals.
license: MIT
---
# Hybrid RAG & Retrieval Evals

## Objective
Build production retrieval-augmented generation systems that verify grounding before generating answers and measure recall objectively.

## Architecture Playbook
1. **Chunking & Indexing**:
   - Split documents by semantic structure (headings, code blocks, tables) at 300-600 tokens with 10-15% overlap.
   - Store parent section metadata (`doc_id`, `section`, `url`, `updated_at`) for clickable citations and staleness filtering.
2. **Hybrid Retrieval + Reranking**:
   - Run lexical BM25 search alongside dense embeddings and fuse candidates with Reciprocal Rank Fusion (RRF).
   - Rerank the top 25 candidates down to the 5-8 highest-precision passages before injecting them into the prompt context.
3. **Citation Grounding & Abstention**:
   - Require inline `[source_id]` references for every factual claim and explicitly abstain when retrieved context does not support an answer.
4. **Automated Eval Harness**:
   - Maintain a golden set of 50+ real queries measuring `Recall@5`, `MRR`, citation faithfulness, and refusal accuracy on every retrieval change.
