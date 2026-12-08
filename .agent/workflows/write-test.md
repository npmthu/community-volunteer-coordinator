# Write a test

1. Test behavior at the smallest useful boundary, usually a service or component.
2. Prefer explicit inputs and assertions; avoid broad mocks that duplicate implementation.
3. Keep test data local and deterministic. Never use real secrets or shared production data.
4. Run `npm test` and include the relevant result in the pull request.
