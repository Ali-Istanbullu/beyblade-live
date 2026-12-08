CREATE TABLE "config_history" (
	"id" serial PRIMARY KEY NOT NULL,
	"config" jsonb NOT NULL,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" text PRIMARY KEY NOT NULL,
	"round_id" uuid,
	"type" text NOT NULL,
	"source" text NOT NULL,
	"user_id" text NOT NULL,
	"nickname" text NOT NULL,
	"payload" jsonb NOT NULL,
	"received_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "round_scores" (
	"round_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"nickname" text NOT NULL,
	"team" text NOT NULL,
	"points" double precision NOT NULL,
	"rank" integer NOT NULL,
	CONSTRAINT "round_scores_round_id_user_id_pk" PRIMARY KEY("round_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "rounds" (
	"id" uuid PRIMARY KEY NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	"winner" text,
	"red_speed" double precision,
	"blue_speed" double precision
);
--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_round_id_rounds_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."rounds"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "round_scores" ADD CONSTRAINT "round_scores_round_id_rounds_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."rounds"("id") ON DELETE no action ON UPDATE no action;