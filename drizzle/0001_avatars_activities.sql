CREATE TABLE "activities" (
	"id" text PRIMARY KEY NOT NULL,
	"household_id" text NOT NULL,
	"kind" text NOT NULL,
	"actor_id" text NOT NULL,
	"participant_ids" text[] DEFAULT '{}' NOT NULL,
	"title" text NOT NULL,
	"area_id" text,
	"at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "avatar" jsonb;--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activities_household_at_idx" ON "activities" USING btree ("household_id","at");