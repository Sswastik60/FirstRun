# Control A vs. Variant B — Screen Wireframes (Stage 1 Sketch)

Both variants share the exact same layout, copy, instructions, endpoint reference, `Run` button placement, and response viewer. Only **one variable** changes: whether the request builder starts empty (Control A) or pre-filled (Variant B).

## Shared Header & Task Prompt
- **Title:** `FirstRun — API Quickstart Sandbox`
- **Task Instruction:** `"Send a sample POST request to /api/demo-request with { \"project\": \"firstrun\", \"action\": \"ping\" } and header Content-Type: application/json to verify your first API call."`
- **Anonymous Session Badge (Footer/Subtle):** Displays truncated anonymous ID (`anon_xxxx`) so judges can verify two fresh identities during the demo without cluttering the task.

## Variant Comparison

```text
+-------------------------------------------------------------------+
| FirstRun — API Quickstart Sandbox                                 |
| Task: Send a sample POST request to /api/demo-request with        |
|       header Content-Type: application/json and body:             |
|       {"project": "firstrun", "action": "ping"}                   |
+-------------------------------------------------------------------+
|                                                                   |
|  CONTROL A (flag: "" / control)   |  VARIANT B (flag: "prefilled")|
|  -------------------------------  |  ---------------------------- |
|  Method:  [ SELECT v ] (empty)    |  Method:  [ POST v ]          |
|  URL:     [                   ]   |  URL:     [ /api/demo-request]|
|  Headers: [                   ]   |  Headers: [ {"Content-Type":  |
|           [                   ]   |             "application/json"|
|  Body:    [                   ]   |  Body:    [ {"project":       |
|           [                   ]   |             "firstrun",       |
|                                   |             "action":"ping"} ]|
|           [   Run Request   ]     |           [   Run Request   ] |
|                                                                   |
+-------------------------------------------------------------------+
| Response Panel (Shared)                                           |
| Status: 200 OK (or waiting / validation error)                    |
| { "ok": true, "message": "First API call succeeded!", ... }       |
+-------------------------------------------------------------------+
```

## Parity Rules (Experiment Integrity)
1. **Identical copy & instructions:** Control A still receives the exact endpoint path, headers, and JSON body in the instructions text so the test measures *pre-filled runnable UX* vs. *manual entry*, not missing documentation.
2. **Identical button & response area:** Same labels, colors, placement, and response formatting.
3. **Conversion trigger:** Only a server-confirmed `200 OK` from `/api/demo-request` fires `first_request_success` (deduplicated once per identity).
