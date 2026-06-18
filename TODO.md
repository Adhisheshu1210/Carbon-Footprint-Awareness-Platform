# TODO - EcoTrace History / Multi-user IP History

## Step 1: Backend schema + identity mapping
- [x] Inspect existing DB tables in `server.ts`
- [ ] Add `user_identities` table: ip (unique) -> username (editable) -> createdAt -> lastActiveDate
- [ ] Add helper to resolve username by IP (fallback default name)


## Step 2: Write events under the correct user
- [ ] Update `POST /api/actions/log` to also insert into `user_events_day` (username, eventDate, ip, actionId/actionName/category/co2SavedKg, op=add)
- [ ] Ensure duplicate guard still works per user per day
- [ ] Update deletion (`DELETE /api/actions/:id`) to insert a remove-op event (or recompute day aggregates)

## Step 3: New history/admin APIs
- [ ] `GET /api/users` list all users with: username, ip, lastActiveDate, streak, totalAdds, totalRemoves
- [ ] `PUT /api/users/:ip/rename` edit nickname
- [ ] `GET /api/users/:ip/history?days=N` day-wise added/removed + checklist of completed habits
- [ ] `GET /api/users/active?days=N` active users leaderboard

## Step 4: Frontend History tab
- [ ] Update `src/App.tsx` to add a new tab = "history"
- [ ] Create `src/components/History.tsx`
- [ ] Create user list UI: All Users + Active Users
- [ ] Add rename UI (inline edit) per user
- [ ] Add detail view for selected user: streak series + day-wise added/removed + completed tasks

## Step 5: Types + integration
- [ ] Update `src/types.ts` with new request/response types
- [ ] Verify existing Dashboard/ActionLog still work

## Step 6: Testing
- [ ] Run `npm run dev`
- [ ] Verify: multi-IP simulation (by using different clients or modifying X-Forwarded-For)
- [ ] Verify rename persistence
- [ ] Verify history correctness (added/removed totals per day)

---

## Implementation Note
The environment is missing `ripgrep`, so code scanning uses targeted file reads/edits rather than `search_files`.


