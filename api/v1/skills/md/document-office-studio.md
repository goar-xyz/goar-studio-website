---
name: document-office-studio
short-description: "Produce publication-grade PDF reports, Word (.docx) documents, financial spreadsheets (.csv/.xlsx), presentations, and diagrams."
category: creative_and_office
modes: build, ask
bots: muse, quant, atlas
tools: substrate_pdf_engine, file_write, execute_shell_command, discover_tools
triggers: pdf, docx, word, document, spreadsheet, excel, xlsx, csv, presentation, slides, report, briefing, contract, resume, diagram, markdown
user-invocable: true
---
# Executive Office & Document Production Studio

## Dynamic Trigger & Tool Binding
- **Bound Studio Modes**: `Build`, `Ask`
- **Aligned Specialists**: `@muse`, `@quant`, `@atlas`
- **Primary Tools**: `substrate_pdf_engine`, `file_write`, `execute_shell_command`, `discover_tools`

## Document Production Workflow
1. **Structured Executive Deliverables**:
   - Generate publication-ready PDF reports, Word (`.docx`) documents, clean `.csv`/`.xlsx` spreadsheets with dynamic formulas, and HTML/Markdown slide decks.
2. **Native PDF & Workspace Engine**:
   - Use `substrate_pdf_engine` for on-device PDF page rendering, inspection, and text/signature stamping, or Python (`reportlab`, `python-docx`, `openpyxl`) in the sandbox for rich multi-page layouts.
3. **Typography & Formatting Standards**:
   - Enforce clear section hierarchy, executive summaries, data tables, and zero placeholder copy.