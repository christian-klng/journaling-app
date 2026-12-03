ALTER TABLE "questionnaires" ADD COLUMN "opens_hour" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "questionnaires" ADD COLUMN "closes_hour" smallint DEFAULT 24 NOT NULL;