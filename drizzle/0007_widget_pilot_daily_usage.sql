CREATE TABLE `widget_pilot_daily_usage` (
	`license_id` text NOT NULL,
	`day` text NOT NULL,
	`opens` integer NOT NULL,
	PRIMARY KEY(`license_id`, `day`)
);
--> statement-breakpoint
ALTER TABLE `widget_pilot_usage` ADD `last_open_day` text;
--> statement-breakpoint
CREATE TRIGGER widget_pilot_open_insert
AFTER INSERT ON widget_pilot_usage
WHEN NEW.last_open_day IS NOT NULL
BEGIN
  INSERT INTO widget_pilot_daily_usage (license_id, day, opens)
  VALUES (NEW.license_id, NEW.last_open_day, NEW.opens)
  ON CONFLICT (license_id, day) DO UPDATE SET opens = opens + excluded.opens;
END;
--> statement-breakpoint
CREATE TRIGGER widget_pilot_open_update
AFTER UPDATE OF opens ON widget_pilot_usage
WHEN NEW.last_open_day IS NOT NULL AND NEW.opens > OLD.opens
BEGIN
  INSERT INTO widget_pilot_daily_usage (license_id, day, opens)
  VALUES (NEW.license_id, NEW.last_open_day, NEW.opens - OLD.opens)
  ON CONFLICT (license_id, day) DO UPDATE SET opens = opens + excluded.opens;
END;
