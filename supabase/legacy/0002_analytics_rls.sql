-- Row-Level Security policies for dealer analytics tables.
-- A dealer can read ONLY events and daily_car_stats rows belonging to their own dealer_id.
-- Raw inserts happen strictly through the server-side /api/track endpoint.

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_car_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS events_dealer_select ON public.events;
CREATE POLICY events_dealer_select
  ON public.events
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.dealers d
      WHERE d.id = events.dealer_id
        AND d.user_id = current_setting('app.current_user_id', true)
    )
  );

DROP POLICY IF EXISTS daily_car_stats_dealer_select ON public.daily_car_stats;
CREATE POLICY daily_car_stats_dealer_select
  ON public.daily_car_stats
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.dealers d
      WHERE d.id = daily_car_stats.dealer_id
        AND d.user_id = current_setting('app.current_user_id', true)
    )
  );
