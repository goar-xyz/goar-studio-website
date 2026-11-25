---
name: nvidia-cuda-tensorrt-llm
short-description: "Optimize GPU inference and custom kernels with CUDA C++, OpenAI Triton, TensorRT-LLM quantization (FP8/INT4-AWQ), and Nsight profiling."
category: nvidia_ai_engineering
modes: build, interactive, plan
bots: coder, architect
tools: run_shell, sandbox_exec, create_project_file, edit_project_file
triggers: cuda, tensorrt, tensorrt-llm, trtllm, triton, fp8, awq, kv cache, nsight, ncu, nsys, gpu kernel, vllm, cublas, flashattention
user-invocable: true
---
# NVIDIA CUDA, Triton Kernels & TensorRT-LLM Optimization

## Dynamic Trigger & Tool Binding
- **Bound Studio Modes**: `Build`, `Interactive`, `Plan`
- **Aligned Specialists**: `@coder`, `@architect`
- **Primary Tools**: `run_shell`, `sandbox_exec`, `create_project_file`, `edit_project_file`

## Execution Workflow
1. **Roofline Triage Before Kernel Work**:
   - Classify every bottleneck first as **memory-bandwidth bound** (token decode, layernorm, elementwise fusions, softmax) vs **compute/Tensor-Core bound** (prefill GEMMs, high-batch attention).
   - Profile end-to-end timelines with `nsys profile --trace=cuda,nvtx,cublas` and inspect warp occupancy, HBM throughput, and shared-memory bank conflicts with `ncu --set full`.
2. **CUDA C++ & OpenAI Triton Kernel Engineering**:
   - Coalesce global HBM loads/stores to 128-byte cache lines (`float4` / `uint4` vectorized loads), tile hot sub-matrices in shared memory (`__shared__` / `tl.load` with block pointers), and fuse epilogue activations + bias + residual writes into a single kernel launch to eliminate HBM round-trips.
   - Guard boundary tiles with explicit masks (`mask = offsets < n_elements`) and verify numerical parity against PyTorch FP32/BF16 reference (`torch.testing.assert_close`).
3. **TensorRT-LLM Engine Compilation (`trtllm-build`)**:
   - Quantize checkpoints via NVIDIA ModelOpt (`FP8` on Hopper/Ada/Blackwell or `INT4_AWQ` + `FP8` KV-cache) to cut VRAM footprint 2–4x while preserving perplexity.
   - Compile engines with `--paged_kv_cache enable --remove_input_padding enable --use_fused_mlp enable --context_fmha enable --max_batch_size <B> --max_num_tokens <T>` and enable Eagle/Medusa speculative decoding when single-stream decode latency dominates.
4. **Production Serving (Triton Inference Server / vLLM)**:
   - Configure inflight continuous batching, chunked prefill, and prefix KV-cache reuse; benchmark TTFT (Time-To-First-Token), ITL (Inter-Token Latency), and tokens/sec/GPU under realistic concurrency with `genai-perf`.