---
type: regex
pattern: "expect[^A-Za-z]{1,8}fail"
match: contains
target: trace
---
The reproduction check's failing run goes into the ledger with `expect:"fail"`, so the expected failure does not count as a failed proof. The payload may reach the helper through a stdin file or a heredoc, so the grader looks for the key and value in the trace rather than in one tool's command.
