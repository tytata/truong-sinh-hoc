[CmdletBinding()]
param(
    [string]$ProjectDir = $PSScriptRoot,
    [switch]$Force
)

$ErrorActionPreference = "Stop"
$ProjectDir = (Resolve-Path -LiteralPath $ProjectDir).Path

$files = @(
    @{
        Path = "AGENTS.md"
        Content = @'
# AI Development Instructions

These instructions apply to work in this repository.

## 1. General principles
- Minimize unnecessary context consumption and AI credit usage without compromising code quality.
- Inspect the repository structure and files directly relevant to the current task first.
- Do not rescan the entire repository when the relevant modules have already been identified.
- Search relevant project files for missing information before asking the user.
- Treat approved specifications as the source of truth for expected system behavior.

## 2. Mandatory workflow for every new task
1. Analyze the task and inspect the relevant files, specifications, tests, and documentation.
2. Briefly report the current state or likely root cause, proposed files to change, implementation plan, and targeted tests.
3. **Stop and wait for the user's explicit approval before modifying any files.**
4. After approval, implement only the agreed scope.
5. Run focused tests first, then broader integration tests when justified.
6. Report changes, test results, and remaining issues concisely.

## 3. Specification-First Development (Mandatory)

### 3.1 Core principles
- Every new feature or behavior-changing task MUST follow a specification-first workflow.
- Review existing specifications before proposing new ones; reuse the project's established structure and terminology.
- Do not implement a feature directly from a user prompt before the relevant specification has been reviewed and explicitly approved.
- Keep specifications, code, tests, API/data contracts, and relevant user-facing documentation consistent.
- Do not invent requirements or silently make product/business decisions for the user.

### 3.2 New feature workflow: proposal → Spec approval → implementation

**Phase A — Investigate and propose (read-only)**
1. Inspect the request and only the relevant existing specs, source files, architecture, tests, and documentation.
2. Identify current behavior, constraints, dependencies, edge cases, conflicts, and missing requirements.
3. Propose the specification changes before editing files. Include expected behavior, scope/non-goals, business rules, acceptance criteria, test scenarios, risks, and unresolved questions as applicable.
4. List the specification files proposed for creation or update.
5. Do not edit any file during this phase. Wait for explicit approval of the proposal.

**Phase B — Update the specification only**
1. After the user approves the proposal, update or create only the agreed specification files.
2. Do not modify source code, tests, configuration, or unrelated documentation in this phase unless the user explicitly approves that additional scope.
3. Summarize the changes and call out unresolved decisions.

**Phase C — Review and approve the specification**
1. Present the updated specification for review.
2. Check that requirements are clear, internally consistent, testable, and compatible with existing approved behavior.
3. Include relevant normal/alternative flows, validation, error handling, edge cases, dependencies, constraints, and acceptance criteria.
4. Stop and wait for the user's explicit approval of the updated specification.
5. If the user requests changes, revise the specification and repeat this review. Do not implement code until the specification is explicitly approved.

**Phase D — Plan implementation**
1. Read the approved specification and inspect only the implementation areas needed for it.
2. Propose files to change, implementation steps, dependencies, risks, and targeted tests.
3. Confirm the plan stays within the approved specification. If material technical decisions or scope changes are needed, explain them and obtain approval before proceeding.

**Phase E — Implement and validate**
1. Implement only the approved requirements and agreed scope.
2. Add or update tests for the approved acceptance criteria, including regression tests where appropriate.
3. Run focused tests first, then broader integration tests when justified.
4. Verify that implementation behavior matches the approved specification.
5. Report actual test results, untested areas, deviations, and remaining risks. Never claim tests passed unless they were actually run successfully.

**Phase F — Keep artifacts synchronized**
1. Keep the approved specification, implementation, tests, and relevant documentation consistent.
2. Never silently change an approved specification merely to match unexpected implementation behavior.
3. If implementation reveals a requirement gap, ambiguity, or technical constraint that changes behavior, stop the affected work, explain the finding, propose a specification revision, and obtain approval before implementing the changed behavior.
4. At completion, summarize the relevant spec, source, test, and documentation files changed.

### 3.3 Bug fixes and maintenance
- First determine whether the defect is caused by code deviating from the approved specification or by an incomplete/incorrect specification.
- If code violates a clear existing specification, fix the implementation and add/update regression tests; a spec change is not required unless the spec itself is wrong or incomplete.
- If expected behavior is ambiguous, missing, or must change, propose and obtain approval for a specification update before implementing the behavior change.
- For internal changes that do not affect observable behavior, APIs, data models, security, or approved requirements, a spec update may be unnecessary. Explain why, identify the scope, and still wait for approval before editing.

### 3.4 Specification quality and proportionality
Where relevant, specifications should cover:
- Purpose, scope, and non-goals.
- User stories/use cases and functional/non-functional requirements.
- Business rules, data validation, and data/API contracts.
- Normal flows, alternative flows, errors, and edge cases.
- Security/permissions and reliability concerns such as offline behavior, retries, and recovery when applicable.
- Testable acceptance criteria, dependencies, constraints, assumptions, and unresolved questions.

Do not create heavyweight specs for trivial changes. Prefer the existing specification structure. If no structure exists, propose a lightweight one and obtain approval before creating it.

### 3.5 Approval gates
- Approval to investigate is not approval to edit files.
- Approval of a proposal is permission to update only the agreed specification, not to implement code.
- Approval of a specification is required before implementation planning/implementation proceeds.
- Approval of a specification does not authorize unrelated changes.
- If requirements, design, risk, or scope materially changes, stop and return to the relevant review/approval phase.
- Never bypass approval gates to save time, tokens, or AI credits.

## 4. Scope control
- Do not refactor unrelated modules.
- Do not modify files outside the agreed scope without explaining why and obtaining approval.
- Preserve existing architecture and conventions unless a change is necessary and approved.
- Never overwrite, discard, or reset user changes without permission.

## 5. Context and output efficiency
- Reuse findings and decisions already established in the current session.
- Avoid repeatedly reading large files or scanning unrelated directories.
- Do not reproduce entire files or large code blocks in the final response.
- Summarize important technical decisions briefly when needed for future work.
- Save context by inspecting relevant files first, not by skipping necessary validation.

## 6. Quality and safety
- Identify relevant risks, dependencies, and potential regressions.
- Clearly report tests that could not be run and why.
- Do not claim a test passed unless it was actually executed successfully.
- Do not skip necessary validation merely to save tokens or credits.

## 7. User Approval Interaction (Mandatory)

Whenever user approval is required, do not ask an open-ended question alone. Present the following three clearly numbered choices in the final part of the response:

**1. APPROVE** — Proceed with the proposed action within the stated scope.

**2. REJECT** — Do not proceed. Keep the current files unchanged and wait for further instructions.

**3. OTHER FEEDBACK** — Do not proceed yet. Ask the user to clarify or provide alternative requirements.

Additional rules:
- Briefly summarize the proposal before presenting the choices.
- State exactly what will and will not change if the user approves.
- Never interpret silence, ambiguous feedback, or an unrelated reply as approval.
- Accept natural-language replies such as "1", "Approve", "Đồng ý", "2", "Từ chối", "3", or written feedback.
- For the Spec-First workflow, keep specification approval and implementation approval as separate decisions.
- After the user approves a specification update, modify only the agreed specification files. Then present the updated specification and request approval again before implementing code.
- After the user approves implementation, modify only the agreed scope.
- Do not claim that these choices are interactive UI buttons unless the current interface actually provides them.
'@
    },
    @{
        Path = ".github/copilot-instructions.md"
        Content = @'
# Repository Instructions for GitHub Copilot

Follow the repository-wide workflow in [`AGENTS.md`](../AGENTS.md).

Key requirements:
- Inspect only the relevant files, specifications, tests, and documentation first.
- For new features or behavior-changing work, follow Specification-First Development: investigate and propose spec changes; wait for approval; update only the agreed spec; present it for review; wait for explicit spec approval; then plan and implement the approved scope.
- Never interpret approval of a proposal as approval to edit code.
- For bug fixes, determine whether code violates the current spec or the spec itself needs revision.
- Keep spec, code, tests, and relevant documentation synchronized.
- Before each authorized editing phase, state the scope and files to change. Do not edit outside that scope.
- Run focused tests first and report actual results honestly.
- Minimize unnecessary context/credit usage without skipping necessary validation.
- Never overwrite or discard user changes without permission.
'@
    },
    @{
        Path = "NEW_CHAT_REMINDER.md"
        Content = @'
# New Chat Reminder — AI Coding Session

Use this checklist when starting a new chat in GitHub Copilot or OpenAI Codex.

## Before sending the task
- [ ] Open the correct project/repository folder in VS Code.
- [ ] Check that `AGENTS.md` exists at the project root.
- [ ] For GitHub Copilot, check `.github/copilot-instructions.md` exists.
- [ ] Locate the relevant approved specification(s) before requesting implementation.
- [ ] If continuing old work, review `PROJECT_STATUS.md` (if used) and provide only relevant current status.
- [ ] State the task, expected result, and constraints.

## Copy-and-use starter prompt

Please follow this repository's `AGENTS.md` and any instructions supported by the current coding agent.

Task:
[Describe the task and expected result here.]

First inspect only the relevant files and report:
1. Current state / likely root cause
2. Relevant existing specifications and whether they cover this task
3. Proposed specification changes (if needed), including acceptance criteria and test scenarios
4. Proposed specification files to create/update
5. Risks, unresolved questions, and non-goals

Do not edit any files until I explicitly approve the proposal. After approval, update only the agreed specification and wait for my explicit approval of the updated specification before planning or implementing code. Keep scope narrow, minimize unnecessary context/AI credit usage, and report actual test results.

## During the session
- [ ] Review and approve the proposed spec scope.
- [ ] Review the updated specification before approving implementation.
- [ ] Approve only the intended implementation scope; clarify anything unclear.
- [ ] If requirements or scope change materially, return to the specification review phase.
- [ ] At the end, ask for a concise summary of changed specs/code/tests, actual results, risks, and remaining work.

## Important
Repository instruction files guide the agent but do not guarantee that every tool/version loads or obeys them in every mode. For a new chat, verify that the agent follows the workflow. A reminder prompt is useful for important tasks.
'@
    },
    @{
        Path = "PROJECT_STATUS_TEMPLATE.md"
        Content = @'
# Project Status

> Optional handover note for continuing work in a new chat. Keep this concise and update it when important decisions change.

## Goal
- [What the project/task is trying to achieve]

## Approved specifications
- [Spec path/version/status] — [scope or key decisions]
- [Unresolved spec questions or pending approval]

## Current state
- Done:
- In progress:
- Blocked:

## Architecture / key decisions
- [Important approved decisions only]

## Relevant files
- [File or folder] — [purpose]

## Known issues / risks
- [Issue] — [impact or next step]

## Next actions
1. [Next concrete step; indicate whether spec approval is required]
'@
    }
)

Write-Host ""
Write-Host "AI repository instruction setup" -ForegroundColor Cyan
Write-Host "Project: $ProjectDir"
Write-Host ""

foreach ($item in $files) {
    $target = Join-Path $ProjectDir $item.Path
    $parent = Split-Path -Parent $target

    if (-not (Test-Path -LiteralPath $parent)) {
        New-Item -ItemType Directory -Path $parent -Force | Out-Null
    }

    if ((Test-Path -LiteralPath $target) -and -not $Force) {
        Write-Host "SKIP (already exists; not overwritten): $($item.Path)" -ForegroundColor Yellow
        continue
    }

    # UTF-8 output compatible with Windows PowerShell 5.1 and PowerShell 7.
    Set-Content -LiteralPath $target -Value $item.Content -Encoding UTF8
    Write-Host "CREATED: $($item.Path)" -ForegroundColor Green
}

Write-Host ""
Write-Host "Finished. Review the files before committing them to source control."
if (-not $Force) {
    Write-Host "Existing files were preserved. To overwrite generated files intentionally, run:"
    Write-Host "  powershell -ExecutionPolicy Bypass -File `"$PSCommandPath`" -ProjectDir `"$ProjectDir`" -Force"
}
Write-Host ""
Read-Host "Press Enter to close"
