CREATE TYPE "public"."agency_application_status" AS ENUM('pending', 'under_review', 'accepted', 'rejected', 'waitlisted');--> statement-breakpoint
CREATE TYPE "public"."agency_scholarship_status" AS ENUM('draft', 'published', 'closed', 'expired');--> statement-breakpoint
CREATE TABLE "agency_applications" (
	"id" varchar PRIMARY KEY NOT NULL,
	"scholarship_id" varchar NOT NULL,
	"student_user_id" text NOT NULL,
	"agency_user_id" text NOT NULL,
	"documents_url" varchar,
	"status" "agency_application_status" DEFAULT 'pending' NOT NULL,
	"notes" text,
	"reviewed_at" timestamp,
	"reviewed_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "agency_scholarships" (
	"id" varchar PRIMARY KEY NOT NULL,
	"agency_user_id" text NOT NULL,
	"title" varchar NOT NULL,
	"description" text,
	"status" "agency_scholarship_status" DEFAULT 'draft' NOT NULL,
	"country" varchar,
	"field_of_study" varchar,
	"degree_level" varchar,
	"amount" numeric(12, 2),
	"currency" varchar(3),
	"deadline" timestamp,
	"eligibility_criteria" text,
	"requirements" text,
	"max_applicants" integer,
	"current_applicants" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "agency_applications" ADD CONSTRAINT "agency_applications_scholarship_id_agency_scholarships_id_fk" FOREIGN KEY ("scholarship_id") REFERENCES "public"."agency_scholarships"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_applications" ADD CONSTRAINT "agency_applications_student_user_id_user_id_fk" FOREIGN KEY ("student_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_applications" ADD CONSTRAINT "agency_applications_agency_user_id_user_id_fk" FOREIGN KEY ("agency_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_applications" ADD CONSTRAINT "agency_applications_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agency_scholarships" ADD CONSTRAINT "agency_scholarships_agency_user_id_user_id_fk" FOREIGN KEY ("agency_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;