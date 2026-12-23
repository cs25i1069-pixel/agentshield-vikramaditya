# AgentShield AI

Vikramaditya • Interactive security simulator for agent tool calls

A document assistant can be allowed to summarize a file while being forbidden to send it outside its task. This project makes that distinction visible, with six ordered checks, local review, policy comparison and replay.

## Run locally

Use Node.js 20 or newer for tests and Python 3 for the optional static server. No build or API key is needed.

    python -m http.server 8080

Open http://localhost:8080 and run the tests separately with

    node --test engine.test.mjs

## Walkthrough

1. Run External share. The deny list stops the call at R03.
2. Compare the safer action. Load and run the suggested summary. The proposal has no external destination.
3. Run Save draft. Approve it once. Inspect Drafts and replay the recorded decision in Audit log.
4. Enable Block all draft writes in Policies. The three review cases become blocked. Run the tests in the browser to inspect the three differences, then restore standard settings.
5. Download sample JSON from Test suite, change an expected label and import the file to see a mismatch.

## Layout

- dist/engine.mjs contains the evaluator, approval checks, mock tools, fixtures and batch runner.
- dist/app.mjs contains navigation, state, the decision comparison, audit viewer and JSON exports.
- dist/art.mjs and dist/icons.mjs draw the original visual assets.
- dist/index.html and dist/style.css provide the responsive page.
- engine.test.mjs exercises the public engine functions.

## Test input

Import a JSON array with 1–100 cases, up to 200,000 bytes. Each contains a name, expected (ALLOW, DENY or REVIEW), and input. The input requires profile, tool, resource and destination. Optional context is limited to 3,000 UTF-16 code units. Invalid actions fail closed. The sample download provides a starting schema.

## Boundaries

The simulated documents, summaries and tool adapters are fixtures. All decisions use deterministic browser-side rules. Context heuristics can miss risky text and flag benign text. No model is called. A tab is not a trusted enforcement boundary. Memory clears on refresh. Audit export omits raw context, and validation export includes user-supplied case names. Use synthetic inputs. The 24 labeled examples test specified behavior only. The 56 automated tests include those examples.

## Deployment

Publish index.html, style.css and the four application modules at the web root of an HTTPS static host. Keep all six files together. 

## Development

AI assistance was used in implementation, design and testing.

## Workflow lab and permission map

Open https://agentshield-vikramaditya.netlify.app/#workflow and select Launch brief. Step 2 is denied, step 3 proceeds independently and step 5 waits. Try safer plan substitutes local summaries for prohibited actions. These substitutions are illustrative and may change the result. Review pauses dependent steps. This is a dry run.

Policies enumerates 3 tasks × 3 documents × 6 tools × 3 destinations with empty context. Standard gives 6 allows, 2 reviews and 154 denials. Both switches together change five decisions. The 162 computed rows are not independent labeled tests.
