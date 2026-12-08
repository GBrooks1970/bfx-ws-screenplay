---
version: 1
created: YYYY-MM-DDTHH:MMZ
updated: YYYY-MM-DDTHH:MMZ
project: bfx-ws-screenplay
type: implementation-plan
item: item-reference
status: proposed
approved: in-progress
delivered: pending
language: en-GB
---

<!--
  Copy to docs/implementation-plans/YYYY-MM-DD_<item>-<slug>.md and link from
  the adjacent _index.md. Follow README.md, Development Workflow.
  Replace placeholders, use actual UTC minutes and keep language last. Remove this
  comment from the saved plan. A bounded task may use a descriptive reference.

  Event                   status         approved        delivered
  Drafting                draft          pending         pending
  Presented in full       proposed       in-progress     pending
  Explicitly authorised   approved       "YYYY-MM-DD"    pending
  Work started            in-progress    approval date   in-progress
  Acceptance verified     implemented    approval date   "YYYY-MM-DD"

  Use quoted UTC calendar dates. Approval follows or coincides with creation.
  Delivery follows or coincides with approval. Keep updated and the index current.
  Add approved-by and merge-authority on approval. Record the exact version, owner,
  scope, date and decision. Retain confidential evidence with the maintainer and
  publish only an authorised summary. Commit the approved plan and index first.
  Verify the decision and commit on resume. Obtain each merge decision separately.

  Stop on blocked, deferred, rejected, cancelled or superseded. Record why and
  preserve established dates. Use pending for inactive undated milestones and
  in-progress for ongoing ones. Check authority again before resuming.
  Keep the approved design intact. For a material change save a new _vN.md file,
  increment version, describe the changes, link adjacent filenames in supersedes
  and superseded-by, update both index rows and seek fresh approval.
  On verified delivery add delivered-by, pull-request and merge-commit where
  applicable. Explain exceptions. Append evidence below. A merge alone leaves
  delivery in progress while acceptance checks remain open.
-->

# [Item and title]

**Goal.** [Describe the outcome and the requirement it serves.]

  - [What is in scope and what stays unchanged?]
  - [Which observable results establish acceptance?]

## Evidence gathered before planning

[Record the inspected revision, current behaviour, prior decisions, read-only
checks, findings, limitations and how each affects the design.]

## Proposed design

[Explain affected files, interfaces, data flow, alternatives, trade-offs, risks
and mitigations. Identify any required decisions. Scale detail to the change.]

## Steps

1. [Identify the specification unit, current protocol evidence, feature review and required ADRs where applicable.]
2. [Order the changes. Name each file, dependency pin and prerequisite.]
3. [Identify records to reconcile after verification.]

## Verification

[Give commands, expected evidence, acceptance criteria and a control that must fail.
Respect the live smoke and nightly schedules. Distinguish environmental blocks. Record failures and skips.]

## Delivery and rollback

[Identify branches, PR boundaries, publication scope, who may merge, follow-up work,
how to reverse the change and how to verify recovery.]

## Decisions put to the owner

  - [Question, options, recommendation and reason.]
  - [Record the answer and date, distinguishing individual choices from full approval.]

## Owner authorisation

[Present the complete saved version and stop. After approval, record the decision
as described above. Identify separate permissions and any outstanding decisions.]

## Outcome

[Append actual delivery, differences and reasons, PRs, merge decisions and times,
commit IDs, checks, remaining work and links to implementation logs or walkthroughs.]
