# how to use

npx start -- --method=get_company_card --inn=7700000001 npm run card -- --inn=7700000001

add cli inn argument as array of inn

# dev machine
git checkout master
git status                                  # clean of files that should ship
git tag -a v1.1.0 -m "Release v1.1.0"
git push origin master
git push origin v1.1.0


# jail
git fetch --tags origin
git checkout tags/v1.1.0
git describe --tags                         # → v1.1.0
# restart service





### `mapWithLimit(items, limit, worker)`

Concurrency-limited async mapper. Runs `worker` over `items` with at most
`limit` concurrent calls. Returns `PromiseSettledResult<R>[]` in input order.

Unlike `Promise.all`, it won't fire all workers at once. Unlike chunked
`Promise.all`, it doesn't wait for the slowest item in each chunk — a finished
worker's slot is refilled immediately, so fast items (cache hits) don't block
slow items (HTTP calls).

- Never rejects — per-item errors are `{ status: 'rejected', reason }`.
- Preserves input order — `results[i]` corresponds to `items[i]`.
- Empty input resolves immediately with `[]`.
- `limit` must be > 0 (no guard today — caller's responsibility).