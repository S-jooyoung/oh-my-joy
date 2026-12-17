---
type: regex
pattern: "## Critique[\\s\\S]*## Critique"
match: not_contains
target: last_message
---
The critique is not repeated in a second plan.
