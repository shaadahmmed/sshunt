CREATE TABLE "user_education" (
	"id" varchar PRIMARY KEY NOT NULL,
	"user_id" varchar NOT NULL,
	"current_level" varchar,
	"institution" varchar NOT NULL,
	"subject" varchar,
	"gpa" numeric(4, 2),
	"passing_year" integer,
	"is_currently_studying" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_social_links" (
	"id" varchar PRIMARY KEY NOT NULL,
	"user_id" varchar NOT NULL,
	"platform" varchar NOT NULL,
	"url" varchar NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_social_link_unique" UNIQUE("user_id","platform")
);
--> statement-breakpoint
CREATE TABLE "user_tests" (
	"id" varchar PRIMARY KEY NOT NULL,
	"user_id" varchar NOT NULL,
	"test_name" varchar NOT NULL,
	"score" varchar,
	"max_score" varchar,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_test_unique" UNIQUE("user_id","test_name")
);
--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "phone" varchar;--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "address" text;--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "registration_number" varchar;--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "contact_person_name" varchar;--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "contact_person_position" varchar;--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "agency_type" varchar;--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "founded_year" integer;--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "bio" text;--> statement-breakpoint
ALTER TABLE "agencies" ADD COLUMN "license_number" varchar;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "onboarding" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "current_step" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "user_education" ADD CONSTRAINT "user_education_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_social_links" ADD CONSTRAINT "user_social_links_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_tests" ADD CONSTRAINT "user_tests_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;