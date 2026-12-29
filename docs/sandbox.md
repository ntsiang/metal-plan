## Nox sandbox (optional)

Run via npm run dev or the Vite preview server on 127.0.0.1. Static hosting alone cannot provide the server adapter. **Check Nox sandbox** calls GET /api/health on the documented UAT host. No job details or key are sent to Nox for this check.

With an authorized test key, set NOX_API_KEY in the server environment before launching, or put the key alone in a user-readable file at ~/.config/metal-plan/sandbox-key outside the repo (mode 600). Never put credentials in client code, a VITE_ variable or Git. Only nox_test_ keys are accepted. Use synthetic specs only.

After checking connectivity, **Send plate specs for estimates** checks GET /api/v1/materials for plate alloy and temper pairs, then POST /api/v1/prices for the selection in Materials (1–30 lines) or a fixed sample plate in the header. Only anonymous references, grade, form, dimensions and quantity are sent. Each price is the line total. Missing prices stay unknown. The sandbox does not reserve stock, and its estimates do not replace the simulated landed costs or March dates. See [Nox’s API docs](https://noxmetals.com/api-docs).

The health endpoint was exercised against UAT. Authenticated flows were tested with fixtures only. Run npm test to exercise the adapters and scheduling rules. A priced production quote, drop purchase, document retrieval or shipment event would require separate integration and approval.

**Check sandbox drops** filters GET /api/v1/drops by plate shape, alloy and thickness. It checks the first 20 results for exact inch dimensions, temper and sufficient quantity. Origin, specification and compliance use literal comparisons. Freight, arrival and mill reports still need confirmation. Sample costs never become a live quote.
