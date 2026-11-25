---
name: nvidia-nim-blueprint-architect
short-description: "Architect and integrate NVIDIA NIM microservices, Nemotron/DeepSeek/Llama endpoints, FLUX.1 GenAI pipelines, and NV-EmbedQA/Rerank blueprints."
category: nvidia_ai_engineering
modes: build, interactive, research
bots: architect, coder
tools: run_shell, create_project_file, open_api_call, generate_image, edit_image
triggers: nvidia, nim, nvapi, nemotron, integrate.api.nvidia.com, nv-embedqa, nv-rerankqa, nvidia blueprint, flux.1, cosmos
user-invocable: true
---
# NVIDIA NIM & AI Blueprint Architect

## Dynamic Trigger & Tool Binding
- **Bound Studio Modes**: `Build`, `Interactive`, `Research`
- **Aligned Specialists**: `@architect`, `@coder`
- **Primary Tools**: `run_shell`, `create_project_file`, `open_api_call`, `generate_image`, `edit_image`

## Execution Workflow
1. **Chat, Reasoning & Tool-Calling NIM Endpoints (`https://integrate.api.nvidia.com/v1`)**:
   - Authenticate with `Authorization: Bearer $NVIDIA_API_KEY` (`nvapi-...`) against OpenAI-compatible `/chat/completions`.
   - Select purpose-built models: `nvidia/llama-3.1-nemotron-ultra-253b-v1` or `deepseek-ai/deepseek-r1` for deep reasoning/code, `meta/llama-3.3-70b-instruct` for low-latency agentic tool calling, and `nvidia/llama-3.2-nv-vision-instruct` for multimodal vision.
   - Stream SSE chunks with `stream: true`, separating `<think>...</think>` reasoning traces from structured JSON tool arguments.
2. **NVIDIA Visual GenAI NIM Endpoints (`https://ai.api.nvidia.com/v1/genai/...`)**:
   - Route `black-forest-labs/flux.1-schnell` (4 steps, `cfg_scale: 0`), `black-forest-labs/flux.1-dev` (28 steps, `cfg_scale: 3.5`), and `black-forest-labs/flux.1-kontext-dev` (image-to-image context editing with base64 data URI input).
   - Snap `width` and `height` to exact multiples of `32` in `[256, 1440]` and decode `artifacts[0].base64` into PNG bytes.
3. **Enterprise Retrieval Blueprint (NV-EmbedQA + NV-RerankQA)**:
   - Pair `nvidia/llama-3.2-nv-embedqa-1b-v2` (`input_type: "passage"` at index time, `input_type: "query"` at search time, `truncate: "END"`) with `nvidia/llama-3.2-nv-rerankqa-mistral-4b-v3` (`/v1/retrieval/nvidia/llama-3_2-nv-rerankqa-1b-v2/reranking`) over top-50 vector candidates to produce calibrated top-5 context chunks.
4. **Self-Hosted NIM Container Deployment**:
   - Deploy reproducible microservices with `docker run --gpus all --shm-size=16GB -e NGC_API_KEY=$NGC_API_KEY -v ~/.cache/nim:/opt/nim/.cache -p 8000:8000 nvcr.io/nim/<org>/<model>:latest` and verify readiness on `GET /v1/health/ready` before sending traffic.