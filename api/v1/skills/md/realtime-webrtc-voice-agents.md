---
name: realtime-webrtc-voice-agents
description: "Build low-latency bidirectional voice AI experiences with VAD, barge-in interruption, streaming transcription, and live audio playback."
category: ai-ml
user-invocable: true
---
# Real-Time Voice Agent Architecture

## Best Practices
1. Handle barge-in immediately: cancel queued TTS buffers the moment user speech VAD triggers.
2. Keep audio capture in 16 kHz / 24 kHz PCM frames with echo cancellation enabled.
3. Use short, spoken-friendly responses without Markdown tables or raw URLs during active voice mode.
