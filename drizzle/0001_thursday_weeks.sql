-- Weeks now run Friday 00:00 to Thursday 23:59 (Europe/London), so a vote is for
-- the coming Thursday. Existing weeks were keyed by their Monday; move each one
-- to the Friday before it, which ends on the same Thursday. Dates are worked out
-- in London time, so a week spanning a clock change stays at local midnight.
-- Only Monday keys move, so no row can collide with another during the update.
UPDATE "votes"
SET "week_start" = (
	extract(epoch FROM (
		((to_timestamp("week_start" / 1000.0) AT TIME ZONE 'Europe/London')::date - 3)::timestamp
		AT TIME ZONE 'Europe/London'
	)) * 1000
)::bigint
WHERE extract(isodow FROM to_timestamp("week_start" / 1000.0) AT TIME ZONE 'Europe/London') = 1;
